import crypto from 'crypto';
import { Readable } from 'stream';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { put, del } from '@vercel/blob';

const createConvertApi = require('convertapi');

export const config = {
  maxDuration: 60,
  api: {
    bodyParser: {
      sizeLimit: '4mb',
    },
  },
};

const DEFAULT_GROQ_MODEL = 'openai/gpt-oss-20b';
const GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions';

function getConvertApiClient() {
  if (!process.env.CONVERT_API_SECRET) {
    throw new Error('CONVERT_API_SECRET is missing in server environment.');
  }
  return createConvertApi(process.env.CONVERT_API_SECRET);
}

// Lightweight per-instance IP rate limiter
const RATE_WINDOW_MS = 60 * 1000;
const RATE_MAX_GENERAL = 30;
const RATE_MAX_AI = 15;
const rateBuckets = new Map();

function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function isRateLimited(ip, isAiAction) {
  const now = Date.now();
  const key = `${ip}:${isAiAction ? 'ai' : 'gen'}`;
  const limit = isAiAction ? RATE_MAX_AI : RATE_MAX_GENERAL;
  const entry = rateBuckets.get(key);

  if (!entry || now > entry.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    if (rateBuckets.size > 3000) {
      for (const [k, v] of rateBuckets.entries()) {
        if (now > v.resetAt) rateBuckets.delete(k);
      }
    }
    return false;
  }

  entry.count += 1;
  return entry.count > limit;
}

function isPrivateOrLocalHost(hostname = '') {
  const host = String(hostname).trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (
    host === 'localhost' ||
    host === '::1' ||
    host === '0.0.0.0' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost')
  ) {
    return true;
  }
  // IPv6 private/link-local (fc00::/7, fe80::/10)
  if (/^(fc|fd|fe[89ab])[0-9a-f]{0,2}:/i.test(host)) return true;
  // IPv4 literal checks
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true; // Cloud metadata / link-local
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  }
  return false;
}

function isValidHttpUrl(value) {
  if (!value || typeof value !== 'string') return false;
  try {
    const parsed = new URL(value.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    if (isPrivateOrLocalHost(parsed.hostname)) return false;
    return true;
  } catch {
    return false;
  }
}

function isVercelBlobUrl(value) {
  if (!isValidHttpUrl(value)) return false;
  try {
    const parsed = new URL(value.trim());
    if (parsed.protocol !== 'https:') return false;
    const h = parsed.hostname.toLowerCase();
    return h.endsWith('.public.blob.vercel-storage.com') || h.endsWith('.blob.vercel-storage.com');
  } catch {
    return false;
  }
}

async function safeDeleteBlobs(urls = []) {
  const uniqueBlobUrls = Array.from(new Set(urls.filter((u) => isVercelBlobUrl(u))));
  if (uniqueBlobUrls.length === 0) return;
  try {
    await del(uniqueBlobUrls);
  } catch (err) {
    console.warn('[blob-cleanup-warning]', err?.message || err);
  }
}

function sanitizeWinAnsiText(text, { singleLine = false } = {}) {
  let str = String(text || '');
  str = singleLine ? str.replace(/[\r\n]+/g, ' ') : str.replace(/\r\n?/g, '\n');
  return str.replace(/[^\x09\x0A\x20-\x7E\xA0-\xFF]/g, '?');
}

function safeHexToRgb(hex, fallback = rgb(0, 0, 0)) {
  if (!hex || typeof hex !== 'string') return fallback;
  let clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) {
    clean = clean.split('').map((c) => c + c).join('');
  }
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return fallback;
  return rgb(
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255
  );
}

function normalizeAngle(deg) {
  const num = Number(deg);
  if (!Number.isFinite(num)) return 0;
  return ((Math.round(num) % 360) + 360) % 360;
}

function normalizePageIndicesToOneBased(indices) {
  if (!Array.isArray(indices) || indices.length === 0) return [];
  const nums = indices
    .map((n) => parseInt(n, 10))
    .filter((n) => Number.isInteger(n) && n >= 0);
  if (nums.length === 0) return [];
  const hasZero = nums.some((n) => n === 0);
  const adjusted = hasZero ? nums.map((n) => n + 1) : nums;
  return Array.from(new Set(adjusted)).sort((a, b) => a - b);
}

function parsePageNumbers(input, totalPages) {
  if (!input || !totalPages) return [];
  const raw = Array.isArray(input) ? input.join(',') : String(input);
  const pages = new Set();

  for (const token of raw.split(',').map((t) => t.trim()).filter(Boolean)) {
    if (token.includes('-')) {
      const [a, b] = token.split('-').map((n) => parseInt(n.trim(), 10));
      if (Number.isInteger(a) && Number.isInteger(b)) {
        const start = Math.max(1, Math.min(a, b));
        const end = Math.min(totalPages, Math.max(a, b));
        for (let i = start; i <= end; i += 1) pages.add(i);
      }
    } else {
      const n = parseInt(token, 10);
      if (Number.isInteger(n) && n >= 1 && n <= totalPages) pages.add(n);
    }
  }

  return Array.from(pages).sort((a, b) => a - b);
}

function extractFirstFileUrl(result) {
  return result?.response?.Files?.[0]?.Url || null;
}

function extractFirstFileSize(result) {
  const size = Number(result?.response?.Files?.[0]?.FileSize);
  return Number.isFinite(size) && size > 0 ? size : null;
}

function computeLineDiffStats(text1 = '', text2 = '') {
  const normalize = (t) =>
    String(t || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

  const countMap = (lines) => {
    const map = new Map();
    for (const line of lines) map.set(line, (map.get(line) || 0) + 1);
    return map;
  };

  const m1 = countMap(normalize(text1));
  const m2 = countMap(normalize(text2));

  let additions = 0;
  let deletions = 0;
  for (const [line, c2] of m2.entries()) {
    const c1 = m1.get(line) || 0;
    if (c2 > c1) additions += c2 - c1;
  }
  for (const [line, c1] of m1.entries()) {
    const c2 = m2.get(line) || 0;
    if (c1 > c2) deletions += c1 - c2;
  }

  return { additions, deletions, totalChanges: additions + deletions };
}

function calculateRecoveryScore(damage = {}, tier = 'Tier 1') {
  let score = 100;
  if (damage.isEncrypted) score -= 20;
  if (damage.hasMissingFonts) score -= 10;
  if (damage.hasCorruptImages) score -= 15;
  if (tier === 'Tier 2') score -= 15;
  if (String(tier).includes('Tier 3')) score -= 60;
  return Math.max(0, score);
}

function parseJsonLoose(raw = '') {
  const cleaned = String(raw)
    .replace(/```json/gi, '')
    .replace(/```/g, '')
    .trim();
  return JSON.parse(cleaned);
}

function normalizeOcrLang(lang) {
  const map = {
    eng: 'en',
    hin: 'auto',
    spa: 'es',
    fra: 'fr',
    deu: 'de',
    chi_sim: 'zh-Hans',
    chi_tra: 'zh-Hant',
    jpn: 'ja',
    kor: 'ko',
    ara: 'ar',
    rus: 'ru',
    por: 'pt',
    ita: 'it',
    nld: 'nl',
    pol: 'pl',
    tur: 'tr',
  };
  const key = String(lang || 'auto').trim().toLowerCase();
  if (map[key]) return map[key];
  const allowed = new Set([
    'auto', 'ar', 'ca', 'zh-hans', 'zh-hant', 'da', 'nl', 'en', 'fi', 'fr',
    'de', 'el', 'he', 'it', 'ja', 'ko', 'lt', 'no', 'pl', 'pt', 'ro', 'ru',
    'sl', 'es', 'sv', 'th', 'tr', 'uk',
  ]);
  if (allowed.has(key)) {
    return key === 'zh-hans' ? 'zh-Hans' : key === 'zh-hant' ? 'zh-Hant' : key;
  }
  return 'auto';
}

function splitTextIntoChunks(text, maxChars = 4000) {
  const chunks = [];
  let remaining = String(text || '').trim();
  while (remaining.length > maxChars) {
    let splitAt = remaining.lastIndexOf('\n\n', maxChars);
    if (splitAt < maxChars * 0.5) splitAt = remaining.lastIndexOf('\n', maxChars);
    if (splitAt < maxChars * 0.5) splitAt = remaining.lastIndexOf(' ', maxChars);
    if (splitAt <= 0) splitAt = maxChars;
    chunks.push(remaining.slice(0, splitAt).trim());
    remaining = remaining.slice(splitAt).trim();
  }
  if (remaining) chunks.push(remaining);
  return chunks;
}

function rawTextToBasicMarkdown(rawText, options = {}) {
  const lines = String(rawText || '').replace(/\r\n?/g, '\n').split('\n');
  const cleaned = lines
    .filter((line) => {
      if (!options.removeNoise) return true;
      const trimmed = line.trim();
      if (/^page\s+\d+(\s+of\s+\d+)?$/i.test(trimmed)) return false;
      if (/^\d{1,4}$/.test(trimmed)) return false;
      return true;
    })
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return '';
      if (options.includeLists && /^[•●◦▪]\s*/.test(trimmed)) {
        return `- ${trimmed.replace(/^[•●◦▪]\s*/, '')}`;
      }
      if (
        options.includeHeadings &&
        trimmed.length <= 70 &&
        /^[A-Z0-9][A-Z0-9\s:–—-]{3,}$/.test(trimmed)
      ) {
        return `## ${trimmed}`;
      }
      return trimmed;
    });
  return cleaned.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function callGroqChat(
  promptText,
  {
    temperature = 0.3,
    model,
    maxCompletionTokens = 4096,
    reasoningEffort = 'low',
  } = {}
) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error('GROQ_API_KEY is missing in server environment.');
  }

  const activeModel = model || process.env.CURRENT_GROQ_MODEL || DEFAULT_GROQ_MODEL;
  const isGptOss = /gpt-oss/i.test(activeModel);

  const payload = {
    model: activeModel,
    messages: [{ role: 'user', content: promptText }],
    temperature,
    max_completion_tokens: maxCompletionTokens,
    ...(isGptOss
      ? { reasoning_effort: reasoningEffort, include_reasoning: false }
      : {}),
  };

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const aiResponse = await fetch(GROQ_CHAT_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const rawText = await aiResponse.text();
    let data = {};
    try {
      data = rawText ? JSON.parse(rawText) : {};
    } catch {
      console.error('[groq-non-json]', {
        model: activeModel,
        status: aiResponse.status,
        attempt,
        preview: rawText.slice(0, 300),
      });
      if (attempt < 2 && aiResponse.ok) {
        await sleep(500);
        continue;
      }
      throw new Error(`Groq returned invalid JSON (HTTP ${aiResponse.status}).`);
    }

    if (aiResponse.status === 429 && attempt < 2) {
      const retryAfterSec = parseFloat(aiResponse.headers.get('retry-after') || '2');
      const waitMs = Math.min(4000, Math.max(800, Number.isFinite(retryAfterSec) ? retryAfterSec * 1000 : 2000));
      console.warn('[groq-rate-limit-retry]', { model: activeModel, waitMs });
      await sleep(waitMs);
      continue;
    }

    if (!aiResponse.ok) {
      throw new Error(data?.error?.message || `Groq API failed (HTTP ${aiResponse.status})`);
    }

    const choice = data?.choices?.[0];
    const content =
      typeof choice?.message?.content === 'string'
        ? choice.message.content.trim()
        : '';

    if (content) return content;

    console.error('[groq-empty-content]', {
      model: activeModel,
      attempt,
      finishReason: choice?.finish_reason,
      usage: data?.usage,
      hasError: Boolean(data?.error),
      rawKeys: Object.keys(data || {}),
    });

    if (attempt < 2) {
      if (choice?.finish_reason === 'length') {
        payload.max_completion_tokens = Math.min(8192, payload.max_completion_tokens * 2);
      }
      await sleep(400);
      continue;
    }

    throw new Error(
      `Groq returned empty content (finish_reason: ${choice?.finish_reason || 'unknown'}).`
    );
  }
}

async function estimateConfidenceScore(sourceText, outputText, taskLabel) {
  try {
    const raw = await callGroqChat(
      `Estimate a conservative quality/completeness score (integer 0 to 100) for the following ${taskLabel} relative to the source document. Reply with ONLY the integer number.\n\nSource excerpt:\n${String(sourceText || '').slice(0, 2500)}\n\nOutput excerpt:\n${String(outputText || '').slice(0, 2500)}`,
      { temperature: 0, maxCompletionTokens: 256, reasoningEffort: 'low' }
    );
    const match = String(raw).match(/\b(100|[1-9]?\d)\b/);
    if (!match) return null;
    const score = parseInt(match[1], 10);
    return Number.isInteger(score) && score >= 0 && score <= 100 ? score : null;
  } catch {
    return null;
  }
}

async function applyTextWatermark(convertapi, fileUrl, wm = {}) {
  let hAlign = 'center';
  let vAlign = 'center';
  if (wm.position === 'top') vAlign = 'top';
  else if (wm.position === 'bottom') vAlign = 'bottom';
  else if (wm.position === 'left') hAlign = 'left';
  else if (wm.position === 'right') hAlign = 'right';

  const params = {
    File: fileUrl,
    Text: String(wm.text || 'CONFIDENTIAL'),
    Style: wm.style || 'stamp',
    FontSize: String(Math.min(200, Math.max(1, Number(wm.fontSize) || 40))),
    Opacity: String(Math.min(100, Math.max(0, Number(wm.opacity ?? 30)))),
    Rotate: String(normalizeAngle(wm.rotation ?? wm.rotate ?? 0)),
    FontColor: wm.color || '#000000',
    HorizontalAlignment: wm.horizontalAlignment || hAlign,
    VerticalAlignment: wm.verticalAlignment || vAlign,
  };

  if (wm.offsetY !== undefined) params.OffsetY = String(wm.offsetY);
  if (wm.offsetX !== undefined) params.OffsetX = String(wm.offsetX);

  const wmResult = await convertapi.convert('text-watermark', params, 'pdf');
  const nextUrl = extractFirstFileUrl(wmResult);
  if (!nextUrl) throw new Error('Watermark API did not return a file URL.');
  return nextUrl;
}

async function fetchUrlBuffer(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch source file (HTTP ${response.status}).`);
  }
  return response.arrayBuffer();
}

async function fetchUrlText(url) {
  if (!url) return '';
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch extracted text (HTTP ${response.status}).`);
  }
  return response.text();
}

async function compressPdfToTarget(convertapi, fileUrl, compressSize, compressUnit) {
  const numericSize = parseInt(compressSize, 10);
  const targetBytes =
    Number.isFinite(numericSize) && numericSize > 0
      ? compressUnit === 'MB'
        ? numericSize * 1024 * 1024
        : numericSize * 1024
      : null;

  const first = await convertapi.convert(
    'compress',
    {
      File: fileUrl,
      ImageQuality: '70',
      ImageResolution: '130',
      Optimize: 'true',
      RemoveDuplicates: 'true',
      RemoveUnusedResources: 'true',
    },
    'pdf'
  );
  let bestUrl = extractFirstFileUrl(first) || fileUrl;
  const firstSize = extractFirstFileSize(first);

  if (targetBytes && firstSize && firstSize > targetBytes) {
    try {
      const aggressive = await convertapi.convert(
        'compress',
        {
          File: fileUrl,
          ImageQuality: '35',
          ImageResolution: '72',
          Optimize: 'true',
          RemoveMetadata: 'true',
          RemoveDuplicates: 'true',
          RemoveUnusedResources: 'true',
        },
        'pdf'
      );
      const aggressiveUrl = extractFirstFileUrl(aggressive);
      const aggressiveSize = extractFirstFileSize(aggressive);
      if (aggressiveUrl && (!aggressiveSize || aggressiveSize < firstSize)) {
        bestUrl = aggressiveUrl;
      }
    } catch {
      // Keep first compressed output if aggressive pass fails
    }
  }

  return bestUrl;
}

async function applyPdfPostTransforms(convertapi, initialUrl, options = {}, tempBlobs = []) {
  let finalUrl = initialUrl;

  if (options.splitRange) {
    const pdfBytes = await fetchUrlBuffer(finalUrl);
    const pdfDoc = await PDFDocument.load(pdfBytes);
    const validPages = parsePageNumbers(options.splitRange, pdfDoc.getPageCount());
    if (validPages.length > 0) {
      const newDoc = await PDFDocument.create();
      const copied = await newDoc.copyPages(
        pdfDoc,
        validPages.map((p) => p - 1)
      );
      copied.forEach((p) => newDoc.addPage(p));
      const blob = await put(`extracted-${Date.now()}.pdf`, await newDoc.save(), {
        access: 'public',
        contentType: 'application/pdf',
      });
      if (options.watermark || options.compress || options.password) {
        tempBlobs.push(blob.url);
      }
      finalUrl = blob.url;
    }
  }

  if (options.watermark) {
    finalUrl = await applyTextWatermark(convertapi, finalUrl, {
      text: options.watermark,
      position: options.watermarkPosition,
      fontSize: options.watermarkFontSize || 24,
      opacity: options.watermarkOpacity ?? 30,
      rotation: options.watermarkRotation ?? 45,
      color: options.watermarkColor || '#000000',
    });
  }

  if (options.compress) {
    try {
      finalUrl = await compressPdfToTarget(
        convertapi,
        finalUrl,
        options.compressSize,
        options.compressUnit
      );
    } catch {
      // Keep uncompressed PDF if compression fails
    }
  }

  if (options.password) {
    const perms = [];
    if (options.permissions?.print) perms.push('Print');
    if (options.permissions?.highPrint) perms.push('HighQualityPrint');
    if (options.permissions?.copy) perms.push('Copy');
    if (options.permissions?.modify) perms.push('Modify');

    const encOpts = {
      File: finalUrl,
      UserPassword: options.password,
      OwnerPassword: options.password,
    };
    if (perms.length > 0) encOpts.Permissions = perms.join(',');

    finalUrl =
      extractFirstFileUrl(await convertapi.convert('encrypt', encOpts, 'pdf')) ||
      finalUrl;
  }

  return finalUrl;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
  }
  body = body || {};

  const { action, fileUrl, password, boxes, pageIndices } = body;
  if (!action || typeof action !== 'string') {
    return res.status(400).json({ error: 'Missing action parameter.' });
  }

  const AI_ACTIONS = new Set([
    'ai-summarizer',
    'translate-pdf',
    'ai-compare',
    'pdf-to-enterprise-md',
    'ai-doc-chat',
    'ai-redact-detect',
    'pdf-to-markdown',
    'ai-study-pack',
  ]);
  const REUSE_INPUT_BLOB_ACTIONS = new Set([
    'ai-summarizer',
    'translate-pdf',
    'ai-doc-chat',
    'redact-pdf',
    'ai-study-pack',
  ]);

  if (isRateLimited(getClientIp(req), AI_ACTIONS.has(action))) {
    return res.status(429).json({
      error: 'Too many requests. Please wait a minute and try again.',
    });
  }

  const rawUrls = Array.isArray(body.fileUrls)
    ? body.fileUrls
    : fileUrl
    ? [fileUrl]
    : [];
  // Strict SSRF protection: uploaded files must come from Vercel Blob storage
  // (html-to-pdf validates public web URLs separately with isValidHttpUrl)
  const fileUrls =
    action === 'html-to-pdf'
      ? rawUrls.filter((u) => isValidHttpUrl(u))
      : rawUrls.filter((u) => isVercelBlobUrl(u));
  const primaryFileUrl = fileUrls[0] || '';

  const noUrlRequired =
    action === 'html-to-pdf' ||
    action === 'ai-redact-detect' ||
    (action === 'pdf-to-word' && Boolean(body.fileBase64));

  if (!noUrlRequired && fileUrls.length === 0) {
    return res.status(400).json({ error: 'No valid uploaded file URLs provided.' });
  }

  const tempBlobsToDelete = [];
  if (action !== 'html-to-pdf' && !REUSE_INPUT_BLOB_ACTIONS.has(action)) {
    tempBlobsToDelete.push(...fileUrls);
  }

  try {
    let result = null;

    // ==========================================
    // 1. PURE PDF-LIB PAGE OPERATIONS
    // ==========================================
    if (action === 'delete-pages') {
      if (!Array.isArray(pageIndices) || pageIndices.length === 0) {
        return res.status(400).json({ error: 'No page indices provided.' });
      }
      const pdfBytes = await fetchUrlBuffer(primaryFileUrl);
      const pdfDoc = await PDFDocument.load(pdfBytes);
      const total = pdfDoc.getPageCount();
      const sorted = parsePageNumbers(pageIndices, total).sort((a, b) => b - a);
      if (sorted.length === 0) {
        return res.status(400).json({ error: 'No valid page numbers to delete.' });
      }
      if (sorted.length >= total) {
        return res.status(400).json({ error: 'Cannot delete all pages from a PDF.' });
      }
      sorted.forEach((p) => pdfDoc.removePage(p - 1));

      const modifiedBytes = await pdfDoc.save();
      const blob = await put(`deleted-pages-${Date.now()}.pdf`, modifiedBytes, {
        access: 'public',
        contentType: 'application/pdf',
      });
      return res.status(200).json({ success: true, downloadUrl: blob.url });
    }

    if (action === 'extract-pages') {
      if (!Array.isArray(pageIndices) || pageIndices.length === 0) {
        return res.status(400).json({ error: 'No page indices provided.' });
      }
      const pdfBytes = await fetchUrlBuffer(primaryFileUrl);
      const pdfDoc = await PDFDocument.load(pdfBytes);
      const validPages = parsePageNumbers(pageIndices, pdfDoc.getPageCount());
      if (validPages.length === 0) {
        return res.status(400).json({ error: 'No valid page numbers to extract.' });
      }
      const newDoc = await PDFDocument.create();
      const copied = await newDoc.copyPages(
        pdfDoc,
        validPages.map((p) => p - 1)
      );
      copied.forEach((page) => newDoc.addPage(page));

      const modifiedBytes = await newDoc.save();
      const blob = await put(`extracted-pages-${Date.now()}.pdf`, modifiedBytes, {
        access: 'public',
        contentType: 'application/pdf',
      });
      return res.status(200).json({ success: true, downloadUrl: blob.url });
    }

    if (action === 'split-pdf') {
      const pdfBytes = await fetchUrlBuffer(primaryFileUrl);
      const pdfDoc = await PDFDocument.load(pdfBytes);
      const count = pdfDoc.getPageCount();
      const urls = [];

      for (let i = 0; i < count; i += 1) {
        const newDoc = await PDFDocument.create();
        const [copiedPage] = await newDoc.copyPages(pdfDoc, [i]);
        newDoc.addPage(copiedPage);
        const bytes = await newDoc.save();
        const blob = await put(`page-${i + 1}-${Date.now()}.pdf`, bytes, {
          access: 'public',
          contentType: 'application/pdf',
        });
        urls.push(blob.url);
      }
      return res.status(200).json({ success: true, downloadUrls: urls });
    }

    // ==========================================
    // 2. AI PII DETECTION & REDACTION
    // ==========================================
    if (action === 'ai-redact-detect') {
      if (!process.env.GROQ_API_KEY) {
        return res.status(200).json({ success: true, entities: [] });
      }
      const text = String(body.text || '').slice(0, 12000);
      if (!text.trim()) {
        return res.status(200).json({ success: true, entities: [] });
      }

      const prompt = `You are a Data Privacy AI. Analyze the following text and extract sensitive information (PII) including Person Names, Phone Numbers, Email Addresses, and Bank Account/Credit Card numbers.
Rules:
1. Return ONLY a valid JSON array of strings. No markdown, explanation, or code blocks.
2. Example format: ["John Doe", "+1-987654321", "johndoe@email.com"]
Text to analyze:
${text}`;

      const content = await callGroqChat(prompt, {
        temperature: 0.1,
        maxCompletionTokens: 1024,
        reasoningEffort: 'low',
      });
      let entities = [];
      try {
        const parsed = parseJsonLoose(content);
        if (Array.isArray(parsed)) {
          entities = parsed.filter((x) => typeof x === 'string' && x.trim()).slice(0, 50);
        }
      } catch {
        entities = [];
      }
      return res.status(200).json({ success: true, entities });
    }

    if (action === 'redact-pdf') {
      const options = body.options || {};
      const pdfBytes = await fetchUrlBuffer(primaryFileUrl);
      const pdfDoc = await PDFDocument.load(pdfBytes);
      const pages = pdfDoc.getPages();
      const totalPages = pages.length;

      if (options.sanitizeMetadata) {
        pdfDoc.setTitle('');
        pdfDoc.setAuthor('');
        pdfDoc.setSubject('');
        pdfDoc.setKeywords([]);
        pdfDoc.setProducer('');
        pdfDoc.setCreator('');
      }

      let labelFont = null;
      if (Array.isArray(boxes) && boxes.length > 0) {
        for (const box of boxes) {
          const rawIdx =
            typeof box.pageIndex === 'number'
              ? box.pageIndex
              : typeof box.page === 'number'
              ? box.page - 1
              : 0;
          const idx = Math.min(totalPages - 1, Math.max(0, rawIdx));
          const page = pages[idx];
          if (!page) continue;

          const { width: actualWidth, height: actualHeight } = page.getSize();

          let scaledX;
          let scaledY;
          let scaledWidth;
          let scaledHeight;

          if (
            Number.isFinite(box.xPct) &&
            Number.isFinite(box.yPct) &&
            Number.isFinite(box.wPct) &&
            Number.isFinite(box.hPct)
          ) {
            scaledX = (box.xPct / 100) * actualWidth;
            scaledY = (box.yPct / 100) * actualHeight;
            scaledWidth = (box.wPct / 100) * actualWidth;
            scaledHeight = (box.hPct / 100) * actualHeight;
          } else {
            const refWidth = Number(box.viewportWidth) > 0 ? Number(box.viewportWidth) : 700;
            const scale = actualWidth / refWidth;
            scaledX = Number(box.x || 0) * scale;
            scaledY = Number(box.y || 0) * scale;
            scaledWidth = Number(box.width || 0) * scale;
            scaledHeight = Number(box.height || 0) * scale;
          }

          if (scaledWidth <= 0 || scaledHeight <= 0) continue;

          const boxColor = safeHexToRgb(box.color, rgb(0, 0, 0));
          const boxOpacity =
            box.opacity !== undefined
              ? Math.min(1, Math.max(0.05, Number(box.opacity) / 100))
              : 1;

          page.drawRectangle({
            x: scaledX,
            y: actualHeight - scaledY - scaledHeight,
            width: scaledWidth,
            height: scaledHeight,
            color: boxColor,
            opacity: boxOpacity,
          });

          if (box.text) {
            if (!labelFont) labelFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
            const safeLabel = sanitizeWinAnsiText(box.text, { singleLine: true });
            const fontSize = Math.max(6, Math.min(12, scaledHeight * 0.65));
            page.drawText(safeLabel, {
              x: scaledX + 4,
              y: actualHeight - scaledY - scaledHeight / 2 - fontSize * 0.35,
              size: fontSize,
              font: labelFont,
              color: rgb(1, 1, 1),
            });
          }
        }
      }

      const modifiedPdfBytes = await pdfDoc.save();
      const blob = await put(`redacted-document-${Date.now()}.pdf`, modifiedPdfBytes, {
        access: 'public',
        contentType: 'application/pdf',
      });
      return res.status(200).json({ success: true, downloadUrl: blob.url });
    }

    // All remaining actions require ConvertAPI
    const convertapi = getConvertApiClient();

    // ==========================================
    // 3. OFFICE / IMAGE / PDF CONVERSIONS
    // ==========================================
    if (action === 'pdf-to-word') {
      const options = body.options || {};
      const convertOptions = {};

      if (body.fileBase64) {
        const fileBuffer = Buffer.from(body.fileBase64, 'base64');
        const safeName = String(body.fileName || 'document.pdf').replace(
          /[^a-zA-Z0-9._-]/g,
          '_'
        );
        convertOptions.File = await convertapi.upload(Readable.from(fileBuffer), safeName);
      } else {
        convertOptions.File = primaryFileUrl;
      }

      if (options.preserveLayout) convertOptions.PreserveLayout = 'true';
      if (options.ocrEnabled) {
        convertOptions.Ocr = 'true';
        convertOptions.OcrLanguage = normalizeOcrLang(options.ocrLanguage || 'en');
      }
      if (options.highQuality || options.ocrEnabled) {
        convertOptions.ImageResolution = '300';
      }

      result = await convertapi.convert('docx', convertOptions, 'pdf');
    } else if (action === 'pdf-to-excel') {
      const options = body.options || {};
      const outputFormat = options.outputFormat === 'csv' ? 'csv' : 'xlsx';
      const outputUrls = [];
      const warnings = [];
      const safePages = normalizePageIndicesToOneBased(options.pageIndices);

      for (const url of fileUrls) {
        const convertOptions = { File: url };

        if (safePages.length > 0) {
          convertOptions.PageRange = safePages.join(',');
        }
        if (options.sourcePassword) {
          convertOptions.Password = options.sourcePassword;
        }

        if (outputFormat === 'csv') {
          convertOptions.EnableOcr = options.ocrEnabled ? 'All' : 'Scanned';
          if (options.ocrLanguage) {
            convertOptions.OcrLanguage = normalizeOcrLang(options.ocrLanguage);
          }
          if (options.highQuality) convertOptions.OcrQuality = 'enhanced';
        } else {
          convertOptions.OcrMode = options.ocrEnabled ? 'force' : 'auto';
          if (options.ocrLanguage) {
            convertOptions.OcrLanguage = normalizeOcrLang(options.ocrLanguage);
          }
          if (options.preserveLayout || options.headerFooter) {
            convertOptions.IncludeFormatting = 'true';
          }
          if (options.multiSheet === true) {
            convertOptions.SingleSheet = 'false';
          } else if (options.multiSheet === false) {
            convertOptions.SingleSheet = 'true';
          }
        }

        try {
          const conv = await convertapi.convert(outputFormat, convertOptions, 'pdf');
          const outUrl = extractFirstFileUrl(conv);
          if (outUrl) outputUrls.push(outUrl);
        } catch (excelErr) {
          if (String(excelErr?.message || '').toLowerCase().includes('tables')) {
            return res.status(400).json({
              error: 'No tables found. PDF must contain structured table data for Excel/CSV export.',
            });
          }
          throw excelErr;
        }
      }

      if (outputUrls.length === 0) {
        throw new Error('Excel conversion produced no output.');
      }

      if (options.dataCleaning) {
        warnings.push('Data cleaning option is not natively supported by ConvertAPI pdf-to-xlsx.');
      }
      if (options.watermark) {
        warnings.push('Text watermark overlay is not supported directly on Excel/CSV files.');
      }
      if (options.merge && outputUrls.length > 1) {
        warnings.push('Multi-workbook Excel merging is not available server-side; returning individual files.');
      }

      const processedUrls = [];
      for (const outUrl of outputUrls) {
        let finalItemUrl = outUrl;
        if (options.password) {
          if (outputFormat === 'xlsx') {
            const protectedRes = await convertapi.convert(
              'protect',
              { File: finalItemUrl, EncryptPassword: options.password },
              'xlsx'
            );
            finalItemUrl = extractFirstFileUrl(protectedRes) || finalItemUrl;
          } else {
            warnings.push('CSV files are plain text and cannot be password-encrypted.');
          }
        }
        processedUrls.push(finalItemUrl);
      }

      if (processedUrls.length > 1) {
        return res.status(200).json({
          success: true,
          downloadUrls: processedUrls,
          downloadUrl: processedUrls[0],
          ...(warnings.length ? { warnings } : {}),
        });
      }
      return res.status(200).json({
        success: true,
        downloadUrl: processedUrls[0],
        ...(warnings.length ? { warnings } : {}),
      });
    } else if (action === 'pdf-to-powerpoint') {
      const options = body.options || {};
      const targetFmt = options.outputFormat === 'ppt' ? 'ppt' : 'pptx';
      const outputUrls = [];
      const warnings = [];
      const safePages = normalizePageIndicesToOneBased(options.pageIndices);

      for (const url of fileUrls) {
        const convertOptions = { File: url };
        if (options.ocrEnabled) convertOptions.Ocr = 'true';
        if (options.highQuality || options.dpi === '300' || options.dpi === '600') {
          convertOptions.ImageResolution = String(options.dpi || '300');
        }
        if (options.preserveLayout) convertOptions.PreserveLayout = 'true';
        if (options.aspectRatio) convertOptions.SlideSize = options.aspectRatio;
        if (safePages.length > 0) {
          convertOptions.PageRange = safePages.join(',');
        }
        const conv = await convertapi.convert(targetFmt, convertOptions, 'pdf');
        const outUrl = extractFirstFileUrl(conv);
        if (outUrl) outputUrls.push(outUrl);
      }

      if (outputUrls.length === 0) {
        throw new Error('PowerPoint conversion produced no output.');
      }

      if (options.merge && outputUrls.length > 1) {
        warnings.push('Multi-deck PPTX merging is not supported server-side; returning converted file(s).');
      }

      const needsTransform = Boolean(options.watermark || options.compress || options.password);
      const transformSingle = async (deckUrl) => {
        if (!needsTransform) return deckUrl;
        let currentUrl = extractFirstFileUrl(
          await convertapi.convert('pdf', { File: deckUrl }, targetFmt)
        );
        if (!currentUrl) return deckUrl;

        currentUrl = await applyPdfPostTransforms(convertapi, currentUrl, {
          watermark: options.watermark,
          watermarkPosition: options.watermarkPosition,
          watermarkFontSize: options.watermarkFontSize || 24,
          watermarkOpacity: options.watermarkOpacity ?? 30,
          watermarkRotation: options.watermarkRotation ?? 45,
          watermarkColor: options.watermarkColor || '#000000',
          compress: options.compress,
          password: options.password,
        });

        const backToDeck = extractFirstFileUrl(
          await convertapi.convert(
            targetFmt,
            {
              File: currentUrl,
              ...(options.password ? { Password: options.password } : {}),
            },
            'pdf'
          )
        );
        return backToDeck || deckUrl;
      };

      if (options.split && outputUrls.length > 1) {
        const transformedUrls = [];
        for (const u of outputUrls) transformedUrls.push(await transformSingle(u));
        return res.status(200).json({
          success: true,
          downloadUrls: transformedUrls,
          ...(warnings.length ? { warnings } : {}),
        });
      }

      const finalUrl = await transformSingle(outputUrls[0]);
      if (outputUrls.length > 1 && !options.merge) {
        const rest = [];
        for (const u of outputUrls.slice(1)) rest.push(await transformSingle(u));
        return res.status(200).json({
          success: true,
          downloadUrls: [finalUrl, ...rest],
          downloadUrl: finalUrl,
          ...(warnings.length ? { warnings } : {}),
        });
      }

      return res.status(200).json({
        success: true,
        downloadUrl: finalUrl,
        ...(warnings.length ? { warnings } : {}),
      });
    } else if (action === 'word-to-pdf' || action === 'excel-to-pdf' || action === 'powerpoint-to-pdf') {
      const options = body.options || {};
      const warnings = [];
      const fromExt =
        action === 'word-to-pdf'
          ? 'docx'
          : action === 'excel-to-pdf'
          ? 'xlsx'
          : 'pptx';
      const convertedUrls = [];

      for (const url of fileUrls) {
        const convertOptions = { File: url };

        if (fromExt === 'pptx') {
          if (Array.isArray(options.pageRange) && options.pageRange.length > 0) {
            convertOptions.PageRange = options.pageRange.join(',');
          } else if (typeof options.pageRange === 'string' && options.pageRange.trim()) {
            convertOptions.PageRange = options.pageRange.trim();
          }
          if (options.publishWhat) convertOptions.PublishWhat = options.publishWhat;
          if (options.slidesPerPage) convertOptions.SlidesPerPage = options.slidesPerPage;
          if (options.frameSlides) convertOptions.FrameSlides = 'true';
          if (options.includeHidden) convertOptions.IncludeHidden = 'true';
          if (options.quality === 'high') convertOptions.Quality = 'high';
          else if (options.quality === 'min') convertOptions.Quality = 'min';
          if (options.jpegCompression) convertOptions.JpegCompression = options.jpegCompression;
          if (options.textCompression) convertOptions.TextCompression = options.textCompression;
          if (options.fontEmbedding) convertOptions.FontEmbedding = options.fontEmbedding;
          if (options.pdfa && options.pdfa !== 'none') {
            convertOptions.Pdfa = 'true';
            convertOptions.PdfaFormat = options.pdfa;
          }
          if (options.metadata) convertOptions.PreserveMetadata = 'true';
          if (options.pdfua) convertOptions.Pdfua = 'true';
        } else {
          if (options.pageSize) convertOptions.PageSize = options.pageSize;
          if (options.orientation) convertOptions.PageOrientation = options.orientation;
          if (options.margins) {
            if (options.margins === 'custom' && options.customMargins) {
              const m = options.customMargins;
              if (m.top) convertOptions.MarginTop = `${m.top}mm`;
              if (m.bottom) convertOptions.MarginBottom = `${m.bottom}mm`;
              if (m.left) convertOptions.MarginLeft = `${m.left}mm`;
              if (m.right) convertOptions.MarginRight = `${m.right}mm`;
            } else {
              convertOptions.PageMargins = options.margins;
            }
          }
          if (options.scaling) convertOptions.Scaling = `${options.scaling}%`;
          if (options.colorMode === 'cmyk' || options.colorMode === 'grayscale') {
            convertOptions.ColorMode = options.colorMode;
          }
          if (options.quality === 'high') convertOptions.ImageResolution = '300';
          else if (options.quality === 'low') convertOptions.ImageResolution = '72';
          if (options.compression === 'high' || options.compression === 'low') {
            convertOptions.Compression = options.compression;
          }
        }
        if (options.dpi) convertOptions.ImageResolution = String(options.dpi);

        const conv = await convertapi.convert('pdf', convertOptions, fromExt);
        const outUrl = extractFirstFileUrl(conv);
        if (outUrl) convertedUrls.push(outUrl);
      }

      if (convertedUrls.length === 0) {
        throw new Error(`${action} produced no output files.`);
      }

      if (options.splitByBookmark) {
        warnings.push('Split-by-bookmark is not natively supported by ConvertAPI.');
      }

      if (options.merge && convertedUrls.length > 1) {
        const mergedPdf = await PDFDocument.create();
        for (const url of convertedUrls) {
          const pdfBytes = await fetchUrlBuffer(url);
          const pdfDoc = await PDFDocument.load(pdfBytes);
          const pages = await mergedPdf.copyPages(pdfDoc, pdfDoc.getPageIndices());
          pages.forEach((p) => mergedPdf.addPage(p));
        }
        const mergedBytes = await mergedPdf.save();
        const blob = await put(`merged-${fromExt}-${Date.now()}.pdf`, mergedBytes, {
          access: 'public',
          contentType: 'application/pdf',
        });
        if (options.splitRange || options.watermark || options.compress || options.password) tempBlobsToDelete.push(blob.url);
        const finalUrl = await applyPdfPostTransforms(convertapi, blob.url, options, tempBlobsToDelete);
        return res.status(200).json({
          success: true,
          downloadUrl: finalUrl,
          ...(warnings.length ? { warnings } : {}),
        });
      }

      const finalUrls = [];
      for (const itemUrl of convertedUrls) {
        finalUrls.push(await applyPdfPostTransforms(convertapi, itemUrl, options, tempBlobsToDelete));
      }

      if (finalUrls.length > 1) {
        return res.status(200).json({
          success: true,
          downloadUrls: finalUrls,
          downloadUrl: finalUrls[0],
          ...(warnings.length ? { warnings } : {}),
        });
      }
      return res.status(200).json({
        success: true,
        downloadUrl: finalUrls[0],
        ...(warnings.length ? { warnings } : {}),
      });
    } else if (action === 'pdf-to-image') {
      const options = body.options || {};
      const perFilePages = Array.isArray(body.pageIndices) ? body.pageIndices : [];
      const allDownloadUrls = [];

      for (let i = 0; i < fileUrls.length; i += 1) {
        const convertOptions = { File: fileUrls[i] };
        let format = options.outputFormat || 'jpg';
        if (format === 'jpeg') format = 'jpg';

        if (options.resolution) convertOptions.ImageResolution = String(options.resolution);
        if (format === 'jpg' && options.quality) {
          convertOptions.Quality = String(options.quality);
        }
        if (options.colorspace && options.colorspace !== 'rgb') {
          convertOptions.ColorSpace = options.colorspace;
        }
        const selectedPages = Array.isArray(perFilePages[i]) ? perFilePages[i] : [];
        if (selectedPages.length > 0) {
          convertOptions.PageRange = selectedPages.map((p) => p + 1).join(',');
        }
        const rotateMap = { 0: 'default', 90: 'rotate90', 180: 'rotate180', 270: 'rotate270' };
        if (options.rotate !== undefined && options.rotate !== null) {
          convertOptions.Rotate = rotateMap[options.rotate] || 'default';
        }
        if (options.flipHorizontal) convertOptions.FlipHorizontal = 'true';
        if (options.flipVertical) convertOptions.FlipVertical = 'true';
        if (options.brightness) convertOptions.Brightness = String(options.brightness);
        if (options.contrast) convertOptions.Contrast = String(options.contrast);
        if (options.gamma) convertOptions.Gamma = String(options.gamma);
        if (options.trimWhite) convertOptions.TrimWhite = 'true';
        if (options.password) convertOptions.Password = options.password;

        const conv = await convertapi.convert(format, convertOptions, 'pdf');
        (conv?.response?.Files || []).forEach((f) => {
          if (f?.Url) allDownloadUrls.push(f.Url);
        });
      }

      return res.status(200).json({ success: true, downloadUrls: allDownloadUrls });
    } else if (action === 'any-to-pdf') {
      const fmt = String(body.format || '').toLowerCase();
      let fromFormat = '';
      if (['docx', 'doc'].includes(fmt)) fromFormat = 'docx';
      else if (['xlsx', 'xls'].includes(fmt)) fromFormat = 'xlsx';
      else if (['pptx', 'ppt'].includes(fmt)) fromFormat = 'pptx';
      else return res.status(400).json({ error: 'Unsupported source format.' });

      result = await convertapi.convert('pdf', { File: primaryFileUrl }, fromFormat);
    } else if (action === 'jpg-to-pdf') {
      const ext = primaryFileUrl.split('.').pop().split('?')[0].toLowerCase();
      let fromFormat = 'jpg';
      if (['png', 'webp', 'gif', 'bmp', 'tiff', 'tif'].includes(ext)) fromFormat = ext;
      result = await convertapi.convert('pdf', { File: primaryFileUrl }, fromFormat);
    } else if (action === 'pdf-to-pdfa') {
      const options = body.options || {};
      let formatLevel = 'pdfa1b';
      if (options.level === 'pdfa2') formatLevel = 'pdfa2b';
      if (options.level === 'pdfa3') formatLevel = 'pdfa3b';
      result = await convertapi.convert(
        'pdfa',
        { File: primaryFileUrl, PdfaFormat: formatLevel },
        'pdf'
      );
    } else if (action === 'compress-pdf') {
      const rawQuality = Number(body.quality);
      const imageQuality = Number.isFinite(rawQuality)
        ? Math.min(100, Math.max(10, Math.round(rawQuality)))
        : 60;
      const imageResolution = imageQuality < 30 ? 72 : imageQuality < 60 ? 110 : 150;
      const removeMetadata = body.removeMetadata !== false;
      const pageRangeInput = typeof body.pageRange === 'string' ? body.pageRange.trim() : '';
      const colorMode = String(body.colorMode || 'color').toLowerCase();
      const pdfBgColor = String(body.pdfBgColor || '#ffffff').trim().toLowerCase();
      const warnings = [];

      if (colorMode === 'grayscale') {
        warnings.push('ConvertAPI pdf/to/compress does not convert color PDFs to grayscale.');
      }
      if (pdfBgColor && pdfBgColor !== '#ffffff' && pdfBgColor !== '#fff') {
        warnings.push('Custom PDF background recoloring is not applied during server compression to avoid obscuring dark text.');
      }

      let sourceForCompress = primaryFileUrl;

      if (pageRangeInput) {
        const srcBytes = await fetchUrlBuffer(primaryFileUrl);
        const srcDoc = await PDFDocument.load(srcBytes);
        const validPages = parsePageNumbers(pageRangeInput, srcDoc.getPageCount());
        if (validPages.length === 0) {
          return res.status(400).json({ error: 'No valid pages matched the page range.' });
        }
        const trimmedDoc = await PDFDocument.create();
        const copied = await trimmedDoc.copyPages(
          srcDoc,
          validPages.map((p) => p - 1)
        );
        copied.forEach((p) => trimmedDoc.addPage(p));
        const trimmedBlob = await put(
          `temp-range-${Date.now()}.pdf`,
          await trimmedDoc.save(),
          { access: 'public', contentType: 'application/pdf' }
        );
        tempBlobsToDelete.push(trimmedBlob.url);
        sourceForCompress = trimmedBlob.url;
      }

      const conv = await convertapi.convert(
        'compress',
        {
          File: sourceForCompress,
          ImageQuality: String(imageQuality),
          ImageResolution: String(imageResolution),
          RemoveMetadata: removeMetadata ? 'true' : 'false',
          Optimize: 'true',
          RemoveDuplicates: 'true',
          RemoveUnusedResources: 'true',
        },
        'pdf'
      );

      const downloadUrl = extractFirstFileUrl(conv);
      if (!downloadUrl) throw new Error('Compression did not return an output file.');
      return res.status(200).json({
        success: true,
        downloadUrl,
        compressedSize: extractFirstFileSize(conv),
        ...(warnings.length ? { warnings } : {}),
      });
    } else if (action === 'repair-pdf') {
      const options = body.options || {};
      const recoveryLevel = options.recoveryLevel || 'auto';
      const applyTransform = options.applyTransform || {};
      const aiCleanup = Boolean(options.aiCleanup);
      const includeReport = options.includeReport !== false;

      const pdfBytes = await fetchUrlBuffer(primaryFileUrl);
      const originalSize = pdfBytes.byteLength;

      const damageReport = {
        isEncrypted: false,
        hasMissingFonts: false,
        hasCorruptImages: false,
        brokenPageCount: 0,
        note: '',
      };

      try {
        await PDFDocument.load(pdfBytes, { ignoreEncryption: false });
      } catch (e) {
        damageReport.note = e.message;
      }
      try {
        await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
      } catch {
        damageReport.isEncrypted = true;
        damageReport.note = 'File is password-protected or heavily damaged.';
      }

      let recoveredBytes = null;
      let recoveryTier = 'Tier 1';

      // Tier 1: Fast pdf-lib structural rebuild
      if (recoveryLevel === 'auto' || recoveryLevel === 'quick') {
        try {
          const pdfDoc = await PDFDocument.load(pdfBytes, {
            ignoreEncryption: true,
            updateMetadata: false,
          });
          recoveredBytes = await pdfDoc.save({ useObjectStreams: false });
        } catch (err) {
          console.log('Repair Tier 1 failed:', err.message);
        }
      }

      // Tier 2: ConvertAPI structural repair (skipped on 'deep' to avoid wasted call)
      if ((!recoveredBytes && recoveryLevel !== 'deep') || recoveryLevel === 'balanced') {
        recoveryTier = 'Tier 2';
        try {
          const repairRes = await convertapi.convert('repair', { File: primaryFileUrl }, 'pdf');
          const repairUrl = extractFirstFileUrl(repairRes);
          if (repairUrl) recoveredBytes = await fetchUrlBuffer(repairUrl);
        } catch (err) {
          console.log('Repair Tier 2 failed:', err.message);
        }
      }

      // Tier 3: Raw text recovery fallback
      if (!recoveredBytes || recoveryLevel === 'deep') {
        recoveryTier = 'Tier 3 (Raw Text Recovered)';
        try {
          const txtRes = await convertapi.convert(
            'txt',
            { File: primaryFileUrl, OcrMode: 'auto' },
            'pdf'
          );
          const txtUrl = extractFirstFileUrl(txtRes);
          const textContent = txtUrl ? await fetchUrlText(txtUrl) : '';
          const newDoc = await PDFDocument.create();
          const font = await newDoc.embedFont(StandardFonts.Helvetica);
          const lines = sanitizeWinAnsiText(textContent).split('\n').slice(0, 200);

          let page = newDoc.addPage([595.28, 841.89]);
          let y = 792;
          for (const line of lines) {
            if (y < 48) {
              page = newDoc.addPage([595.28, 841.89]);
              y = 792;
            }
            if (line.trim()) {
              page.drawText(line.slice(0, 110), { x: 48, y, size: 10, font });
            }
            y -= 13;
          }
          recoveredBytes = await newDoc.save();
        } catch {
          return res.status(500).json({ error: 'PDF could not be recovered by any tier.' });
        }
      }

      // Optional AI metadata cleanup
      if (aiCleanup && process.env.GROQ_API_KEY) {
        try {
          const txtRes = await convertapi.convert('txt', { File: primaryFileUrl }, 'pdf');
          const txtUrl = extractFirstFileUrl(txtRes);
          const extractedText = txtUrl ? await fetchUrlText(txtUrl) : '';
          if (extractedText.trim()) {
            const prompt = `Analyze the following document and suggest clean Title, Author, and Keywords in strict JSON ONLY: {"title": "", "author": "", "keywords": [""]}. No markdown.\n\nContent:\n${extractedText.slice(0, 3000)}`;
            const aiText = await callGroqChat(prompt, {
              temperature: 0.2,
              maxCompletionTokens: 1024,
              reasoningEffort: 'low',
            });
            const meta = parseJsonLoose(aiText);
            const pdfDoc = await PDFDocument.load(recoveredBytes);
            if (typeof meta.title === 'string' && meta.title.trim()) pdfDoc.setTitle(meta.title.trim());
            if (typeof meta.author === 'string' && meta.author.trim()) pdfDoc.setAuthor(meta.author.trim());
            if (Array.isArray(meta.keywords)) {
              pdfDoc.setKeywords(meta.keywords.filter((k) => typeof k === 'string'));
            }
            recoveredBytes = await pdfDoc.save();
          }
        } catch (aiErr) {
          console.log('AI metadata cleanup skipped:', aiErr.message);
        }
      }

      // Upload recovered bytes once and chain transforms strictly via workingBlobUrl
      const tmpBlob = await put(`temp-repaired-${Date.now()}.pdf`, recoveredBytes, {
        access: 'public',
        contentType: 'application/pdf',
      });
      tempBlobsToDelete.push(tmpBlob.url);
      let workingBlobUrl = tmpBlob.url;

      if (applyTransform.compress) {
        try {
          const cUrl = extractFirstFileUrl(
            await convertapi.convert('compress', { File: workingBlobUrl }, 'pdf')
          );
          if (cUrl) workingBlobUrl = cUrl;
        } catch (err) {
          console.log('Post-repair compress skipped:', err.message);
        }
      }

      if (applyTransform.watermark) {
        try {
          workingBlobUrl = await applyTextWatermark(convertapi, workingBlobUrl, {
            text: applyTransform.watermark.text || 'CONFIDENTIAL',
            fontSize: applyTransform.watermark.fontSize || 60,
            opacity: applyTransform.watermark.opacity ?? 30,
            rotation: applyTransform.watermark.rotation ?? -45,
            color: applyTransform.watermark.color || '#ff0000',
          });
        } catch (err) {
          console.log('Post-repair watermark skipped:', err.message);
        }
      }

      if (applyTransform.encrypt?.password) {
        try {
          const encUrl = extractFirstFileUrl(
            await convertapi.convert(
              'encrypt',
              {
                File: workingBlobUrl,
                UserPassword: applyTransform.encrypt.password,
                OwnerPassword: applyTransform.encrypt.password,
                Permissions: 'Print',
              },
              'pdf'
            )
          );
          if (encUrl) workingBlobUrl = encUrl;
        } catch (err) {
          console.log('Post-repair encrypt skipped:', err.message);
        }
      }

      const finalBytes = await fetchUrlBuffer(workingBlobUrl);
      const finalBlob = await put(`repaired-${Date.now()}.pdf`, finalBytes, {
        access: 'public',
        contentType: 'application/pdf',
      });

      const responseData = { success: true, downloadUrl: finalBlob.url };
      if (includeReport) {
        responseData.report = {
          originalSize,
          finalSize: finalBytes.byteLength,
          recoveryTier,
          recoveryScore: calculateRecoveryScore(damageReport, recoveryTier),
          damageReport,
          appliedTransforms: Object.keys(applyTransform).filter((k) => Boolean(applyTransform[k])),
          aiCleanupApplied: aiCleanup,
          timestamp: new Date().toISOString(),
        };
      }
      return res.status(200).json(responseData);
    } else if (action === 'pdf-to-markdown') {
      const options = body.options || {};
      const useLlm = options.llmEnabled !== false;
      let combinedText = '';

      for (const url of fileUrls) {
        const convertOptions = {
          File: url,
          OcrMode: options.ocrEnabled ? 'force' : 'auto',
          ...(options.pageRange ? { PageRange: String(options.pageRange).trim() } : {}),
          ...(options.removeNoise
            ? { RemoveHeadersFooters: 'true' }
            : { IncludeFormatting: 'true' }),
        };
        const txtRes = await convertapi.convert('txt', convertOptions, 'pdf');
        const txtUrl = extractFirstFileUrl(txtRes);
        if (txtUrl) combinedText += `${await fetchUrlText(txtUrl)}\n\n`;
      }
      combinedText = combinedText.slice(0, 20000);
      if (!combinedText.trim()) {
        return res.status(400).json({ error: 'Could not extract text from the PDF.' });
      }

      if (!useLlm) {
        return res.status(200).json({
          success: true,
          markdown: rawTextToBasicMarkdown(combinedText, options),
        });
      }

      if (!process.env.GROQ_API_KEY) {
        return res.status(503).json({ error: 'GROQ_API_KEY is missing on the server.' });
      }

      let prompt = `Convert the following PDF text into clean, structured Markdown (.md).\n\nRules:\n`;
      if (options.includeHeadings) prompt += `- Preserve headings (H1-H6).\n`;
      if (options.includeLists) prompt += `- Format lists as bullets (-) or numbered lists.\n`;
      if (options.includeTables) prompt += `- Format tables as GFM pipe tables.\n`;
      if (options.includeCodeBlocks) prompt += `- Wrap code snippets in triple backticks.\n`;
      if (options.includeBlockquotes) prompt += `- Convert quotes to > blockquotes.\n`;
      if (options.includeImages) {
        const dpiNote = options.imageQuality
          ? ` (target reference: ${options.imageQuality} DPI)`
          : '';
        prompt += `- Note image placeholders as ![alt text](image_url)${dpiNote}.\n`;
      }
      if (options.removeNoise) prompt += `- Remove page numbers, headers, footers, and separators.\n`;
      prompt += `- Use AI intelligence to keep reading order and structure accurate.\n`;
      prompt += `\nDocument Text:\n${combinedText}`;

      const markdown = await callGroqChat(prompt, {
        temperature: 0.2,
        maxCompletionTokens: 6144,
        reasoningEffort: 'low',
      });
      return res.status(200).json({ success: true, markdown });
    } else if (action === 'ocr-pdf') {
      const format = String(body.format || 'txt').toLowerCase();
      const rawExt = String(
        body.sourceFormat || primaryFileUrl.split('.').pop().split('?')[0] || ''
      ).toLowerCase();
      const IMAGE_EXTS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'tiff', 'tif']);

      let sourcePdfUrl = primaryFileUrl;
      if (IMAGE_EXTS.has(rawExt)) {
        const fromFmt = rawExt === 'jpeg' ? 'jpg' : rawExt === 'tif' ? 'tiff' : rawExt;
        const imgToPdf = await convertapi.convert('pdf', { File: primaryFileUrl }, fromFmt);
        sourcePdfUrl = extractFirstFileUrl(imgToPdf) || primaryFileUrl;
      }

      if (format === 'txt') {
        result = await convertapi.convert(
          'txt',
          { File: sourcePdfUrl, OcrMode: 'force' },
          'pdf'
        );
      } else if (format === 'pdfa' || format === 'pdf') {
        result = await convertapi.convert(
          'ocr',
          { File: sourcePdfUrl, OcrMode: 'always', OutputType: 'pdf' },
          'pdf'
        );
      } else if (format === 'xlsx') {
        result = await convertapi.convert(
          'xlsx',
          { File: sourcePdfUrl, OcrMode: 'force' },
          'pdf'
        );
      } else if (format === 'docx') {
        result = await convertapi.convert(
          'docx',
          { File: sourcePdfUrl, Ocr: 'true' },
          'pdf'
        );
      } else {
        result = await convertapi.convert(format, { File: sourcePdfUrl }, 'pdf');
      }
    } else if (action === 'html-to-pdf') {
      const htmlContent = typeof body.htmlContent === 'string' ? body.htmlContent : '';
      const options = body.options || {};
      let targetUrl = typeof body.fileUrl === 'string' ? body.fileUrl.trim() : '';

      if (targetUrl) {
        const mdMatch = targetUrl.match(/\[.*?\]\((.*?)\)/);
        if (mdMatch) targetUrl = mdMatch[1].trim();
        if (!/^https?:\/\//i.test(targetUrl)) targetUrl = `https://${targetUrl}`;
      }

      const convertOptions = {};
      if (options.pageSize) convertOptions.PageSize = options.pageSize;
      if (options.orientation) convertOptions.PageOrientation = options.orientation;
      if (options.margins) {
        if (options.margins === 'custom' && options.customMargins) {
          const m = options.customMargins;
          if (m.top) convertOptions.MarginTop = `${m.top}mm`;
          if (m.bottom) convertOptions.MarginBottom = `${m.bottom}mm`;
          if (m.left) convertOptions.MarginLeft = `${m.left}mm`;
          if (m.right) convertOptions.MarginRight = `${m.right}mm`;
        } else {
          convertOptions.PageMargins = options.margins;
        }
      }
      if (options.scale) {
        const rawScale = parseFloat(options.scale);
        if (Number.isFinite(rawScale) && rawScale > 0) {
          const scalePct = rawScale <= 2 ? Math.round(rawScale * 100) : Math.round(rawScale);
          convertOptions.Scale = Math.min(200, Math.max(10, scalePct));
        }
      }
      if (options.background === false) convertOptions.PrintBackground = 'false';
      if (options.headerFooter) {
        if (options.headerTemplate) convertOptions.HeaderTemplate = options.headerTemplate;
        if (options.footerTemplate) convertOptions.FooterTemplate = options.footerTemplate;
      }
      if (options.waitForSelector) convertOptions.WaitForSelector = options.waitForSelector;
      if (options.waitForTimeout) convertOptions.WaitForTimeout = options.waitForTimeout;

      if (targetUrl && isValidHttpUrl(targetUrl)) {
        convertOptions.Url = targetUrl;
        result = await convertapi.convert('pdf', convertOptions, 'web');
      } else if (htmlContent.trim()) {
        const tempBlob = await put(`source-code-${Date.now()}.html`, htmlContent, {
          access: 'public',
          contentType: 'text/html;charset=utf-8',
        });
        tempBlobsToDelete.push(tempBlob.url);
        convertOptions.File = tempBlob.url;
        result = await convertapi.convert('pdf', convertOptions, 'html');
      } else {
        return res.status(400).json({ error: 'No valid URL or HTML content provided.' });
      }

      let finalUrl = extractFirstFileUrl(result);
      if (!finalUrl) throw new Error('HTML-to-PDF produced no output.');

      finalUrl = await applyPdfPostTransforms(convertapi, finalUrl, {
        watermark: options.watermark,
        password: options.password,
      });
      return res.status(200).json({ success: true, downloadUrl: finalUrl });
    } else if (action === 'protect-pdf') {
      if (!password) return res.status(400).json({ error: 'Password is required.' });
      result = await convertapi.convert(
        'encrypt',
        { File: primaryFileUrl, UserPassword: password, OwnerPassword: password },
        'pdf'
      );
    } else if (action === 'unlock-pdf') {
      if (!password) return res.status(400).json({ error: 'Password is required.' });
      result = await convertapi.convert(
        'decrypt',
        { File: primaryFileUrl, Password: password },
        'pdf'
      );
    } else if (action === 'sign-pdf') {
      const signerName = String(body.signerName || 'Signer').trim();
      const signerEmail = String(body.signerEmail || '').trim();
      const lockDocument = Boolean(body.lockDocument);

      const stampLines = [
        `SIGNED BY: ${signerName.toUpperCase()}`,
        ...(signerEmail ? [`EMAIL: ${signerEmail}`] : []),
        `TIMESTAMP: ${new Date().toISOString()}`,
      ].join('%N%');

      let finalUrl = await applyTextWatermark(convertapi, primaryFileUrl, {
        text: stampLines,
        fontSize: 10,
        opacity: 80,
        rotation: 0,
        horizontalAlignment: 'center',
        verticalAlignment: 'bottom',
        offsetY: -20,
        color: '#4A4A4A',
      });

      if (lockDocument) {
        const ownerSecret =
          process.env.SIGN_LOCK_OWNER_PASSWORD || crypto.randomBytes(16).toString('hex');
        finalUrl =
          extractFirstFileUrl(
            await convertapi.convert(
              'encrypt',
              {
                File: finalUrl,
                OwnerPassword: ownerSecret,
                Permissions: 'Print',
              },
              'pdf'
            )
          ) || finalUrl;
      }
      return res.status(200).json({ success: true, downloadUrl: finalUrl });
    }

    // ==========================================
    // 4. AI TOOLS (GROQ)
    // ==========================================
    else if (
      action === 'ai-summarizer' ||
      action === 'translate-pdf' ||
      action === 'ai-compare' ||
      action === 'pdf-to-enterprise-md' ||
      action === 'ai-doc-chat' ||
      action === 'ai-study-pack'
    ) {
      if (!process.env.GROQ_API_KEY) {
        return res.status(503).json({ error: 'GROQ_API_KEY is missing on the server.' });
      }
      const options = body.options || {};

      if (action === 'ai-compare') {
        const fileUrl2 = isVercelBlobUrl(body.fileUrl2) ? body.fileUrl2 : fileUrls[1];
        if (!primaryFileUrl || !fileUrl2) {
          return res.status(400).json({ error: 'Two valid PDF URLs are required to compare.' });
        }

        const extractOpts = (url) => ({
          File: url,
          ...(options.pageRange ? { PageRange: String(options.pageRange).trim() } : {}),
        });

        const [res1, res2] = await Promise.all([
          convertapi.convert('txt', extractOpts(primaryFileUrl), 'pdf'),
          convertapi.convert('txt', extractOpts(fileUrl2), 'pdf'),
        ]);
        const url1 = extractFirstFileUrl(res1);
        const url2 = extractFirstFileUrl(res2);
        const text1 = (url1 ? await fetchUrlText(url1) : '').slice(0, 10000);
        const text2 = (url2 ? await fetchUrlText(url2) : '').slice(0, 10000);

        let prompt = 'Compare the following two documents and generate a clear report. ';
        if (options.comparisonType === 'semantic') {
          prompt += 'Focus on semantic differences in meaning. ';
        } else if (options.comparisonType === 'visual') {
          prompt += 'Focus on structural/layout differences inferred from text. ';
        } else {
          prompt += 'Perform a line-by-line text comparison. ';
        }
        if (options.ignoreFormatting) prompt += 'Ignore formatting differences. ';
        if (options.ignoreAnnotations) prompt += 'Ignore annotations. ';
        if (options.ignoreImages) prompt += 'Ignore images. ';
        prompt += `\n\nDocument 1 (Original):\n${text1}\n\nDocument 2 (Modified):\n${text2}`;

        const report = await callGroqChat(prompt, {
          temperature: 0.2,
          maxCompletionTokens: 4096,
          reasoningEffort: 'low',
        });
        return res.status(200).json({
          success: true,
          textResult: report,
          text1,
          text2,
          meta: computeLineDiffStats(text1, text2),
        });
      }

      let combinedText = '';
      for (const url of fileUrls) {
        const txtOpts = {
          File: url,
          OcrMode: options.ocrEnabled ? 'force' : 'auto',
          ...(options.pageRange ? { PageRange: String(options.pageRange).trim() } : {}),
          ...(options.noiseReduction || options.clean
            ? { RemoveHeadersFooters: 'true' }
            : {}),
        };
        const txtRes = await convertapi.convert('txt', txtOpts, 'pdf');
        const txtUrl = extractFirstFileUrl(txtRes);
        if (txtUrl) combinedText += `${await fetchUrlText(txtUrl)}\n\n`;
      }
      combinedText = combinedText.slice(0, 15000);

      if (!combinedText.trim()) {
        return res.status(400).json({
          error: 'No readable text extracted from the PDF. Enable OCR for scanned documents.',
        });
      }

      let textResult = '';
      if (action === 'ai-summarizer') {
        const lengthPrompt =
          options.length === 'short'
            ? '3-5 bullets'
            : options.length === 'long'
            ? '2-3 paragraphs'
            : '1 paragraph';
        const typePrompt =
          options.type === 'bullet'
            ? 'bullet points'
            : options.type === 'paragraph'
            ? 'flowing text'
            : 'executive summary';
        const extras = [
          options.language ? ` in ${options.language}` : '',
          options.tone ? ` in a ${options.tone} tone` : '',
          options.includeMetrics ? ' Include key metrics (dates, names, amounts, stats).' : '',
          options.sectionSummary ? ' Provide a section-wise summary.' : '',
          options.highlight ? ' Highlight important sentences with **bold**.' : '',
          options.keywords ? ' Extract top 5-10 keywords.' : '',
          options.actionItems ? ' List action items separately.' : '',
          options.citation ? ' Include page/section references where available.' : '',
          options.confidence ? ' Briefly note any missing context or uncertainty.' : '',
          options.noiseReduction ? ' Ignore headers, footers, and page numbers.' : '',
        ].join('');

        textResult = await callGroqChat(
          `Summarize the following document as ${lengthPrompt}, using ${typePrompt}${extras}\n\nDocument:\n${combinedText}`,
          { temperature: 0.4, maxCompletionTokens: 4096, reasoningEffort: 'low' }
        );
      } else if (action === 'translate-pdf') {
        const targetLang = options.targetLanguage || 'English';
        const sourceLang = options.sourceLanguage || 'auto';
        const tone = options.tone || 'formal';
        const glossary = options.glossary
          ? ` Use this glossary for specific terms: ${options.glossary}.`
          : '';

        const chunks = splitTextIntoChunks(combinedText, 4000);
        const translatedParts = [];
        for (const chunk of chunks) {
          const part = await callGroqChat(
            `Translate the following text from ${sourceLang} to ${targetLang} in a ${tone} tone.${glossary}\nReturn ONLY the translated text.\n\nText:\n${chunk}`,
            { temperature: 0.3, reasoningEffort: 'low', maxCompletionTokens: 4096 }
          );
          translatedParts.push(part);
        }
        textResult = translatedParts.join('\n\n');
      } else if (action === 'pdf-to-enterprise-md') {
        let prompt = `Convert the following raw PDF text into clean structured Markdown (.md).\n1. Use proper headings (# H1, ## H2).\n2. Format lists properly.\n3. Wrap code snippets in triple backticks.\n`;
        if (options.tables) prompt += `4. Reconstruct tables using GFM pipe syntax.\n`;
        if (options.clean) prompt += `5. Remove page numbers, footers, and headers.\n`;
        prompt += `\nRaw Text:\n${combinedText}`;
        textResult = await callGroqChat(prompt, {
          temperature: 0.2,
          maxCompletionTokens: 6144,
          reasoningEffort: 'low',
        });
      } else if (action === 'ai-doc-chat') {
        const question = String(body.question || '').trim();
        if (!question) {
          return res.status(400).json({ error: 'Question is required for document chat.' });
        }
        const replyLang = options.language ? ` Answer in ${options.language}.` : '';
        textResult = await callGroqChat(
          `Answer the question strictly using the document below.${replyLang}\nQuestion: ${question}\n\nDocument:\n${combinedText}`,
          { temperature: 0.3, maxCompletionTokens: 2048, reasoningEffort: 'low' }
        );
      } else if (action === 'ai-study-pack') {
        const studyMode = String(options.studyMode || 'notes').toLowerCase();
        const langNote = options.language ? ` Write in ${options.language}.` : '';

        if (studyMode === 'flashcards') {
          const count = Math.min(15, Math.max(4, Number(options.count) || 8));
          const prompt = `Create ${count} high-yield study flashcards from the document below.${langNote}
Return ONLY a valid JSON array with no markdown or extra text:
[{"front": "Concise question or term", "back": "Clear, exam-ready answer"}]

Document:
${combinedText}`;
          const raw = await callGroqChat(prompt, {
            temperature: 0.3,
            maxCompletionTokens: 4096,
            reasoningEffort: 'low',
          });
          let flashcards = [];
          try {
            const parsed = parseJsonLoose(raw);
            if (Array.isArray(parsed)) {
              flashcards = parsed
                .filter((c) => c && typeof c.front === 'string' && typeof c.back === 'string')
                .slice(0, 15);
            }
          } catch {
            flashcards = [];
          }
          if (flashcards.length === 0) {
            return res.status(502).json({ error: 'Could not generate structured flashcards. Please retry.' });
          }
          return res.status(200).json({ success: true, flashcards });
        }

        if (studyMode === 'quiz') {
          const count = Math.min(12, Math.max(3, Number(options.count) || 6));
          const prompt = `Create ${count} exam-style multiple-choice questions (MCQs) strictly from the document below.${langNote}
Return ONLY a valid JSON array with no markdown or extra text:
[{"question": "...", "options": ["Option A", "Option B", "Option C", "Option D"], "answerIndex": 0, "explanation": "Short reason why this option is correct"}]

Document:
${combinedText}`;
          const raw = await callGroqChat(prompt, {
            temperature: 0.3,
            maxCompletionTokens: 4096,
            reasoningEffort: 'low',
          });
          let quiz = [];
          try {
            const parsed = parseJsonLoose(raw);
            if (Array.isArray(parsed)) {
              quiz = parsed
                .filter(
                  (q) =>
                    q &&
                    typeof q.question === 'string' &&
                    Array.isArray(q.options) &&
                    q.options.length >= 2 &&
                    Number.isInteger(q.answerIndex)
                )
                .map((q) => ({
                  question: q.question,
                  options: q.options.slice(0, 4).map(String),
                  answerIndex: Math.min(q.options.length - 1, Math.max(0, q.answerIndex)),
                  explanation: typeof q.explanation === 'string' ? q.explanation : '',
                }))
                .slice(0, 12);
            }
          } catch {
            quiz = [];
          }
          if (quiz.length === 0) {
            return res.status(502).json({ error: 'Could not generate structured MCQ quiz. Please retry.' });
          }
          return res.status(200).json({ success: true, quiz });
        }

        // Default: structured exam revision notes
        const prompt = `Create comprehensive, exam-ready revision notes from the document below.${langNote}
Structure clearly with:
1. Core Concepts & Definitions
2. Key Formulas / Rules / Dates / Facts (if present)
3. Important Takeaways & Common Exam Points
4. 3-Line Quick Recap

Document:
${combinedText}`;
        textResult = await callGroqChat(prompt, {
          temperature: 0.3,
          maxCompletionTokens: 4096,
          reasoningEffort: 'low',
        });
        return res.status(200).json({ success: true, textResult });
      }

      const meta = {};
      if (options.sentiment) {
        try {
          const senti = await callGroqChat(
            `Analyze sentiment of this text and reply with exactly one word (positive, negative, or neutral):\n${textResult.slice(0, 4000)}`,
            { temperature: 0, maxCompletionTokens: 256, reasoningEffort: 'low' }
          );
          const word = senti.trim().toLowerCase();
          meta.sentiment = ['positive', 'negative', 'neutral'].includes(word) ? word : 'neutral';
        } catch {
          meta.sentiment = 'neutral';
        }
      }
      if (options.confidence) {
        const estimated = await estimateConfidenceScore(
          combinedText,
          textResult,
          action === 'translate-pdf' ? 'translation' : 'summary'
        );
        if (estimated !== null) meta.confidence = estimated;
      }

      return res.status(200).json({
        success: true,
        textResult,
        ...(action === 'translate-pdf' ? { sourceText: combinedText } : {}),
        meta,
      });
    } else {
      return res.status(400).json({ error: `Unknown action request: ${action}` });
    }

    const finalUrl = extractFirstFileUrl(result);
    if (!finalUrl) {
      return res.status(502).json({ error: 'Conversion service returned no output file.' });
    }
    return res.status(200).json({ success: true, downloadUrl: finalUrl });
  } catch (error) {
    console.error(`[master-convert:${action}]`, error);
    return res.status(500).json({
      error: error?.message || 'Server processing failed.',
    });
  } finally {
    await safeDeleteBlobs(tempBlobsToDelete);
  }
}

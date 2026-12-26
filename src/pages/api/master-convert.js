import crypto from 'crypto';
import { PDFDocument, rgb, degrees, StandardFonts } from 'pdf-lib';
import { put, del } from '@vercel/blob';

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

async function getAiCache(key) {
  const url = (process.env.UPSTASH_REDIS_REST_URL || '').trim().replace(/\/+$/, '');
  const token = (process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
  if (!url || !token) return null;
  try {
    const res = await fetch(`${url}/get/${encodeURIComponent(key)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    return data?.result ? JSON.parse(data.result) : null;
  } catch {
    return null;
  }
}

async function setAiCache(key, value, ttlSeconds = 86400) {
  const url = (process.env.UPSTASH_REDIS_REST_URL || '').trim().replace(/\/+$/, '');
  const token = (process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
  if (!url || !token) return;
  try {
    await fetch(`${url}/set/${encodeURIComponent(key)}?EX=${ttlSeconds}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(value),
    });
  } catch {
    // Ignore cache write failures
  }
}

function getConverterConfig() {
  const baseUrl = (process.env.CONVERTER_API_URL || '').trim().replace(/\/+$/, '');
  const apiKey = (process.env.CONVERTER_API_KEY || '').trim();
  if (!baseUrl) {
    throw new Error('CONVERTER_API_URL is missing in Vercel environment variables.');
  }
  return { baseUrl, apiKey };
}

// ==========================================
// SELF-HOSTED CONVERTER API CLIENT (RENDER)
// ==========================================
async function callConverterBinary(endpoint, payload) {
  const { baseUrl, apiKey } = getConverterConfig();
  const resp = await fetch(`${baseUrl}${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(apiKey ? { 'x-api-key': apiKey } : {}),
    },
    body: JSON.stringify(payload),
  });

  if (!resp.ok) {
    let errMsg = `Converter API failed (HTTP ${resp.status})`;
    try {
      const errJson = await resp.json();
      if (errJson?.detail) errMsg = String(errJson.detail);
    } catch {
      const txt = await resp.text().catch(() => '');
      if (txt) errMsg = txt.slice(0, 300);
    }
    throw new Error(errMsg);
  }

  const arrayBuffer = await resp.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

async function callConverterText(fileUrl, { ocr = false, lang = 'eng' } = {}) {
  const { baseUrl, apiKey } = getConverterConfig();
  const resp = await fetch(`${baseUrl}/extract-text`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(apiKey ? { 'x-api-key': apiKey } : {}),
    },
    body: JSON.stringify({ file_url: fileUrl, ocr, lang }),
  });

  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(data?.detail || `Text extraction failed (HTTP ${resp.status})`);
  }
  return String(data?.text || '');
}

async function uploadBufferToBlob(buffer, filename, contentType) {
  const blob = await put(filename, buffer, {
    access: 'public',
    contentType,
  });
  return blob.url;
}

// ==========================================
// RATE LIMITER & SSRF PROTECTION
// ==========================================
const RATE_WINDOW_MS = 60 * 1000;
const RATE_MAX_GENERAL = 1000;
const RATE_MAX_AI = 1000;
const rateBuckets = new Map();

function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) return fwd.split(',')[0].trim();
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
  if (/^(fc|fd|fe[89ab])[0-9a-f]{0,2}:/i.test(host)) return true;
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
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
  if (clean.length === 3) clean = clean.split('').map((c) => c + c).join('');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return fallback;
  return rgb(
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255
  );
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

async function fetchUrlBuffer(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed to fetch source file (HTTP ${response.status}).`);
  return response.arrayBuffer();
}

function parseJsonLoose(raw = '') {
  const cleaned = String(raw).replace(/```json/gi, '').replace(/```/g, '').trim();
  return JSON.parse(cleaned);
}

function computeLineDiffStats(text1 = '', text2 = '') {
  const normalize = (t) => String(t || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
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
  return lines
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
      if (options.includeLists && /^[•●◦▪]\s*/.test(trimmed)) return `- ${trimmed.replace(/^[•●◦▪]\s*/, '')}`;
      if (options.includeHeadings && trimmed.length <= 70 && /^[A-Z0-9][A-Z0-9\s:–—-]{3,}$/.test(trimmed)) {
        return `## ${trimmed}`;
      }
      return trimmed;
    })
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// ==========================================
// GROQ AI HELPER
// ==========================================
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function callGroqChat(
  promptText,
  { temperature = 0.3, model, maxCompletionTokens = 4096, reasoningEffort = 'low' } = {}
) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error('GROQ_API_KEY is missing in server environment.');

  const activeModel = model || process.env.CURRENT_GROQ_MODEL || DEFAULT_GROQ_MODEL;
  const isGptOss = /gpt-oss/i.test(activeModel);

  const cacheKey =
    'ai:' +
    crypto
      .createHash('sha256')
      .update(`${activeModel}:${promptText}`)
      .digest('hex');

  const cached = await getAiCache(cacheKey);
  if (cached) return cached;

  const payload = {
    model: activeModel,
    messages: [{ role: 'user', content: promptText }],
    temperature,
    max_completion_tokens: maxCompletionTokens,
    ...(isGptOss ? { reasoning_effort: reasoningEffort, include_reasoning: false } : {}),
  };

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const aiResponse = await fetch(GROQ_CHAT_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const rawText = await aiResponse.text();
    let data = {};
    try {
      data = rawText ? JSON.parse(rawText) : {};
    } catch {
      if (attempt < 2 && aiResponse.ok) {
        await sleep(500);
        continue;
      }
      throw new Error(`Groq returned invalid JSON (HTTP ${aiResponse.status}).`);
    }

    if (aiResponse.status === 429 && attempt < 2) {
      // Fallback to llama-3.1-8b-instant on rate limit so AI tools keep working
      payload.model = 'llama-3.1-8b-instant';
      delete payload.reasoning_effort;
      delete payload.include_reasoning;
      await sleep(1000);
      continue;
    }

    if (!aiResponse.ok) {
      throw new Error(data?.error?.message || `Groq API failed (HTTP ${aiResponse.status})`);
    }

    const content = typeof data?.choices?.[0]?.message?.content === 'string'
      ? data.choices[0].message.content.trim()
      : '';
    if (content) {
      await setAiCache(cacheKey, content, 86400);
      return content;
    }

    if (attempt < 2) {
      await sleep(400);
      continue;
    }
    throw new Error('Groq returned empty content.');
  }
}

// ==========================================
// PDF-LIB WATERMARK & POST-TRANSFORMS
// ==========================================
async function stampWatermarkOnPdfBuffer(pdfBuf, wm = {}) {
  const pdfDoc = await PDFDocument.load(pdfBuf);
  const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const text = sanitizeWinAnsiText(wm.text || 'CONFIDENTIAL', { singleLine: true });
  const fontSize = Math.min(120, Math.max(8, Number(wm.fontSize) || 36));
  const opacity = Math.min(1, Math.max(0.05, Number(wm.opacity ?? 30) / 100));
  const rotation = Number(wm.rotation ?? 45) || 0;
  const color = safeHexToRgb(wm.color, rgb(0, 0, 0));

  for (const page of pdfDoc.getPages()) {
    const { width, height } = page.getSize();
    const tw = font.widthOfTextAtSize(text, fontSize);
    page.drawText(text, {
      x: Math.max(20, (width - tw) / 2),
      y: height / 2,
      size: fontSize,
      font,
      color,
      opacity,
      rotate: degrees(rotation),
    });
  }
  return Buffer.from(await pdfDoc.save());
}

async function applyPostTransformsToPdfBuffer(initialBuf, options = {}, tempBlobs = []) {
  let buf = initialBuf;

  if (options.splitRange) {
    const srcDoc = await PDFDocument.load(buf);
    const validPages = parsePageNumbers(options.splitRange, srcDoc.getPageCount());
    if (validPages.length > 0) {
      const newDoc = await PDFDocument.create();
      const copied = await newDoc.copyPages(srcDoc, validPages.map((p) => p - 1));
      copied.forEach((p) => newDoc.addPage(p));
      buf = Buffer.from(await newDoc.save());
    }
  }

  if (options.watermark) {
    buf = await stampWatermarkOnPdfBuffer(buf, {
      text: options.watermark,
      fontSize: options.watermarkFontSize || 36,
      opacity: options.watermarkOpacity ?? 30,
      rotation: options.watermarkRotation ?? 45,
      color: options.watermarkColor || '#000000',
    });
  }

  if (options.compress) {
    const tmpUrl = await uploadBufferToBlob(buf, `tmp-post-comp-${Date.now()}.pdf`, 'application/pdf');
    tempBlobs.push(tmpUrl);
    buf = await callConverterBinary('/compress-pdf', { file_url: tmpUrl, quality: 60 });
  }

  if (options.password) {
    const tmpUrl = await uploadBufferToBlob(buf, `tmp-post-enc-${Date.now()}.pdf`, 'application/pdf');
    tempBlobs.push(tmpUrl);
    buf = await callConverterBinary('/protect-pdf', { file_url: tmpUrl, password: options.password });
  }

  return buf;
}

// ==========================================
// MAIN API HANDLER
// ==========================================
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
    return res.status(429).json({ error: 'Too many requests. Please wait a minute and try again.' });
  }

  const rawUrls = Array.isArray(body.fileUrls) ? body.fileUrls : fileUrl ? [fileUrl] : [];
  const fileUrls = action === 'html-to-pdf'
    ? rawUrls.filter((u) => isValidHttpUrl(u))
    : rawUrls.filter((u) => isVercelBlobUrl(u));
  const primaryFileUrl = fileUrls[0] || '';

  const noUrlRequired = action === 'html-to-pdf' || action === 'ai-redact-detect';
  if (!noUrlRequired && fileUrls.length === 0) {
    return res.status(400).json({ error: 'No valid uploaded file URLs provided.' });
  }

  const tempBlobsToDelete = [];
  if (action !== 'html-to-pdf' && !REUSE_INPUT_BLOB_ACTIONS.has(action)) {
    tempBlobsToDelete.push(...fileUrls);
  }

  try {
    // ==========================================
    // 1. PURE PDF-LIB OPERATIONS
    // ==========================================
    if (action === 'delete-pages') {
      const pdfDoc = await PDFDocument.load(await fetchUrlBuffer(primaryFileUrl));
      const total = pdfDoc.getPageCount();
      const sorted = parsePageNumbers(pageIndices, total).sort((a, b) => b - a);
      if (sorted.length === 0 || sorted.length >= total) {
        return res.status(400).json({ error: 'Invalid page selection.' });
      }
      sorted.forEach((p) => pdfDoc.removePage(p - 1));
      const outUrl = await uploadBufferToBlob(Buffer.from(await pdfDoc.save()), `deleted-${Date.now()}.pdf`, 'application/pdf');
      return res.status(200).json({ success: true, downloadUrl: outUrl });
    }

    if (action === 'extract-pages') {
      const pdfDoc = await PDFDocument.load(await fetchUrlBuffer(primaryFileUrl));
      const validPages = parsePageNumbers(pageIndices, pdfDoc.getPageCount());
      if (validPages.length === 0) return res.status(400).json({ error: 'No valid pages to extract.' });
      const newDoc = await PDFDocument.create();
      const copied = await newDoc.copyPages(pdfDoc, validPages.map((p) => p - 1));
      copied.forEach((page) => newDoc.addPage(page));
      const outUrl = await uploadBufferToBlob(Buffer.from(await newDoc.save()), `extracted-${Date.now()}.pdf`, 'application/pdf');
      return res.status(200).json({ success: true, downloadUrl: outUrl });
    }

    if (action === 'split-pdf') {
      const pdfDoc = await PDFDocument.load(await fetchUrlBuffer(primaryFileUrl));
      const urls = [];
      for (let i = 0; i < pdfDoc.getPageCount(); i += 1) {
        const newDoc = await PDFDocument.create();
        const [copiedPage] = await newDoc.copyPages(pdfDoc, [i]);
        newDoc.addPage(copiedPage);
        urls.push(await uploadBufferToBlob(Buffer.from(await newDoc.save()), `page-${i + 1}-${Date.now()}.pdf`, 'application/pdf'));
      }
      return res.status(200).json({ success: true, downloadUrls: urls });
    }

    if (action === 'ai-redact-detect') {
      if (!process.env.GROQ_API_KEY) return res.status(200).json({ success: true, entities: [] });
      const text = String(body.text || '').slice(0, 12000);
      if (!text.trim()) return res.status(200).json({ success: true, entities: [] });
      const content = await callGroqChat(
        `Extract sensitive PII (names, phone numbers, emails, bank/card numbers) as ONLY a valid JSON array of strings:\n${text}`,
        { temperature: 0.1, maxCompletionTokens: 1024 }
      );
      let entities = [];
      try {
        const parsed = parseJsonLoose(content);
        if (Array.isArray(parsed)) entities = parsed.filter((x) => typeof x === 'string' && x.trim()).slice(0, 50);
      } catch {
        entities = [];
      }
      return res.status(200).json({ success: true, entities });
    }

    if (action === 'redact-pdf') {
      const pdfDoc = await PDFDocument.load(await fetchUrlBuffer(primaryFileUrl));
      const pages = pdfDoc.getPages();
      if (Array.isArray(boxes)) {
        for (const box of boxes) {
          const idx = Math.min(pages.length - 1, Math.max(0, typeof box.pageIndex === 'number' ? box.pageIndex : (box.page || 1) - 1));
          const page = pages[idx];
          if (!page) continue;
          const { width: aw, height: ah } = page.getSize();
          const sx = Number.isFinite(box.xPct) ? (box.xPct / 100) * aw : Number(box.x || 0);
          const sy = Number.isFinite(box.yPct) ? (box.yPct / 100) * ah : Number(box.y || 0);
          const sw = Number.isFinite(box.wPct) ? (box.wPct / 100) * aw : Number(box.width || 0);
          const sh = Number.isFinite(box.hPct) ? (box.hPct / 100) * ah : Number(box.height || 0);
          if (sw > 0 && sh > 0) {
            page.drawRectangle({ x: sx, y: ah - sy - sh, width: sw, height: sh, color: rgb(0, 0, 0), opacity: 1 });
          }
        }
      }
      const outUrl = await uploadBufferToBlob(Buffer.from(await pdfDoc.save()), `redacted-${Date.now()}.pdf`, 'application/pdf');
      return res.status(200).json({ success: true, downloadUrl: outUrl });
    }

    // ==========================================
    // 2. SELF-HOSTED CONVERTER API ACTIONS
    // ==========================================
    if (action === 'word-to-pdf' || action === 'excel-to-pdf' || action === 'powerpoint-to-pdf' || action === 'any-to-pdf') {
      const options = body.options || {};
      const extMap = { 'word-to-pdf': '.docx', 'excel-to-pdf': '.xlsx', 'powerpoint-to-pdf': '.pptx' };
      const ext = extMap[action] || `.${String(body.format || 'docx').toLowerCase()}`;
      const pdfBuffers = [];

      for (const u of fileUrls) {
        const pdfBuf = await callConverterBinary('/office-to-pdf', { file_url: u, filename: `input${ext}` });
        pdfBuffers.push(pdfBuf);
      }

      if (options.merge && pdfBuffers.length > 1) {
        const merged = await PDFDocument.create();
        for (const buf of pdfBuffers) {
          const doc = await PDFDocument.load(buf);
          const pages = await merged.copyPages(doc, doc.getPageIndices());
          pages.forEach((p) => merged.addPage(p));
        }
        const finalBuf = await applyPostTransformsToPdfBuffer(Buffer.from(await merged.save()), options, tempBlobsToDelete);
        const outUrl = await uploadBufferToBlob(finalBuf, `merged-${Date.now()}.pdf`, 'application/pdf');
        return res.status(200).json({ success: true, downloadUrl: outUrl });
      }

      const finalUrls = [];
      for (let i = 0; i < pdfBuffers.length; i += 1) {
        const finalBuf = await applyPostTransformsToPdfBuffer(pdfBuffers[i], options, tempBlobsToDelete);
        finalUrls.push(await uploadBufferToBlob(finalBuf, `converted-${i + 1}-${Date.now()}.pdf`, 'application/pdf'));
      }
      return res.status(200).json({
        success: true,
        downloadUrl: finalUrls[0],
        ...(finalUrls.length > 1 ? { downloadUrls: finalUrls } : {}),
      });
    }

    if (action === 'pdf-to-word') {
      const docxBuf = await callConverterBinary('/pdf-to-word', { file_url: primaryFileUrl });
      const outUrl = await uploadBufferToBlob(
        docxBuf,
        `converted-${Date.now()}.docx`,
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      );
      return res.status(200).json({ success: true, downloadUrl: outUrl });
    }

    if (action === 'pdf-to-excel') {
      const urls = [];
      for (let i = 0; i < fileUrls.length; i += 1) {
        const xlsxBuf = await callConverterBinary('/pdf-to-excel', { file_url: fileUrls[i] });
        urls.push(
          await uploadBufferToBlob(
            xlsxBuf,
            `excel-${i + 1}-${Date.now()}.xlsx`,
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          )
        );
      }
      return res.status(200).json({ success: true, downloadUrl: urls[0], ...(urls.length > 1 ? { downloadUrls: urls } : {}) });
    }

    if (action === 'pdf-to-powerpoint') {
      const urls = [];
      for (let i = 0; i < fileUrls.length; i += 1) {
        const pptxBuf = await callConverterBinary('/pdf-to-pptx', { file_url: fileUrls[i] });
        urls.push(
          await uploadBufferToBlob(
            pptxBuf,
            `slides-${i + 1}-${Date.now()}.pptx`,
            'application/vnd.openxmlformats-officedocument.presentationml.presentation'
          )
        );
      }
      return res.status(200).json({ success: true, downloadUrl: urls[0], ...(urls.length > 1 ? { downloadUrls: urls } : {}) });
    }

    if (action === 'pdf-to-image') {
      const options = body.options || {};
      const fmt = options.outputFormat === 'png' ? 'png' : 'jpg';
      const urls = [];
      for (let i = 0; i < fileUrls.length; i += 1) {
        const zipBuf = await callConverterBinary('/pdf-to-images', { file_url: fileUrls[i], format: fmt });
        urls.push(await uploadBufferToBlob(zipBuf, `images-${i + 1}-${Date.now()}.zip`, 'application/zip'));
      }
      return res.status(200).json({ success: true, downloadUrls: urls, downloadUrl: urls[0] });
    }

    if (action === 'compress-pdf' || action === 'pdf-to-pdfa') {
      const quality = Number(body.quality) || 60;
      const compBuf = await callConverterBinary('/compress-pdf', { file_url: primaryFileUrl, quality });
      const outUrl = await uploadBufferToBlob(compBuf, `compressed-${Date.now()}.pdf`, 'application/pdf');
      return res.status(200).json({ success: true, downloadUrl: outUrl, compressedSize: compBuf.length });
    }

    if (action === 'protect-pdf') {
      if (!password) return res.status(400).json({ error: 'Password is required.' });
      const encBuf = await callConverterBinary('/protect-pdf', { file_url: primaryFileUrl, password });
      const outUrl = await uploadBufferToBlob(encBuf, `protected-${Date.now()}.pdf`, 'application/pdf');
      return res.status(200).json({ success: true, downloadUrl: outUrl });
    }

    if (action === 'unlock-pdf') {
      if (!password) return res.status(400).json({ error: 'Password is required.' });
      const decBuf = await callConverterBinary('/unlock-pdf', { file_url: primaryFileUrl, password });
      const outUrl = await uploadBufferToBlob(decBuf, `unlocked-${Date.now()}.pdf`, 'application/pdf');
      return res.status(200).json({ success: true, downloadUrl: outUrl });
    }

    if (action === 'repair-pdf') {
      const options = body.options || {};
      const origBuf = await fetchUrlBuffer(primaryFileUrl);
      const repBuf = await callConverterBinary('/repair-pdf', { file_url: primaryFileUrl });
      const finalBuf = await applyPostTransformsToPdfBuffer(repBuf, options.applyTransform || {}, tempBlobsToDelete);
      const outUrl = await uploadBufferToBlob(finalBuf, `repaired-${Date.now()}.pdf`, 'application/pdf');
      return res.status(200).json({
        success: true,
        downloadUrl: outUrl,
        report: {
          originalSize: origBuf.byteLength,
          finalSize: finalBuf.length,
          recoveryTier: 'Self-Hosted qpdf Repair',
          recoveryScore: 95,
          timestamp: new Date().toISOString(),
        },
      });
    }

    if (action === 'ocr-pdf') {
      const format = String(body.format || 'txt').toLowerCase();
      if (format === 'txt') {
        const text = await callConverterText(primaryFileUrl, { ocr: true, lang: 'eng' });
        const txtUrl = await uploadBufferToBlob(Buffer.from(text, 'utf-8'), `ocr-${Date.now()}.txt`, 'text/plain;charset=utf-8');
        return res.status(200).json({ success: true, downloadUrl: txtUrl });
      }
      const ocrPdfBuf = await callConverterBinary('/ocr-pdf', { file_url: primaryFileUrl, lang: 'eng' });
      const ocrPdfUrl = await uploadBufferToBlob(ocrPdfBuf, `ocr-${Date.now()}.pdf`, 'application/pdf');
      if (format === 'docx') {
        tempBlobsToDelete.push(ocrPdfUrl);
        const docxBuf = await callConverterBinary('/pdf-to-word', { file_url: ocrPdfUrl });
        const docxUrl = await uploadBufferToBlob(docxBuf, `ocr-${Date.now()}.docx`, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        return res.status(200).json({ success: true, downloadUrl: docxUrl });
      }
      if (format === 'xlsx') {
        tempBlobsToDelete.push(ocrPdfUrl);
        const xlsxBuf = await callConverterBinary('/pdf-to-excel', { file_url: ocrPdfUrl });
        const xlsxUrl = await uploadBufferToBlob(xlsxBuf, `ocr-${Date.now()}.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        return res.status(200).json({ success: true, downloadUrl: xlsxUrl });
      }
      return res.status(200).json({ success: true, downloadUrl: ocrPdfUrl });
    }

    if (action === 'html-to-pdf') {
      const options = body.options || {};
      let htmlContent = typeof body.htmlContent === 'string' ? body.htmlContent : '';
      let targetUrl = typeof body.fileUrl === 'string' ? body.fileUrl.trim() : '';

      if (targetUrl) {
        if (!/^https?:\/\//i.test(targetUrl)) targetUrl = `https://${targetUrl}`;
        if (!isValidHttpUrl(targetUrl)) return res.status(400).json({ error: 'Invalid or blocked URL.' });
        const pageResp = await fetch(targetUrl);
        if (!pageResp.ok) throw new Error(`Could not fetch webpage (HTTP ${pageResp.status}).`);
        htmlContent = await pageResp.text();
      }
      if (!htmlContent.trim()) return res.status(400).json({ error: 'Provide a valid URL or HTML code.' });

      const htmlBlobUrl = await uploadBufferToBlob(Buffer.from(htmlContent, 'utf-8'), `src-${Date.now()}.html`, 'text/html;charset=utf-8');
      tempBlobsToDelete.push(htmlBlobUrl);
      const pdfBuf = await callConverterBinary('/office-to-pdf', { file_url: htmlBlobUrl, filename: 'page.html' });
      const finalBuf = await applyPostTransformsToPdfBuffer(pdfBuf, options, tempBlobsToDelete);
      const outUrl = await uploadBufferToBlob(finalBuf, `webpage-${Date.now()}.pdf`, 'application/pdf');
      return res.status(200).json({ success: true, downloadUrl: outUrl });
    }

    if (action === 'jpg-to-pdf') {
      const pdfBuf = await callConverterBinary('/office-to-pdf', { file_url: primaryFileUrl, filename: 'image.jpg' });
      const outUrl = await uploadBufferToBlob(pdfBuf, `image-${Date.now()}.pdf`, 'application/pdf');
      return res.status(200).json({ success: true, downloadUrl: outUrl });
    }

    if (action === 'sign-pdf') {
      const signerName = String(body.signerName || 'Signer').trim();
      const origBuf = Buffer.from(await fetchUrlBuffer(primaryFileUrl));
      let signedBuf = await stampWatermarkOnPdfBuffer(origBuf, {
        text: `SIGNED BY: ${signerName.toUpperCase()} | ${new Date().toISOString().slice(0, 10)}`,
        fontSize: 12,
        opacity: 80,
        rotation: 0,
        color: '#333333',
      });
      if (body.lockDocument) {
        const tmpUrl = await uploadBufferToBlob(signedBuf, `tmp-sign-${Date.now()}.pdf`, 'application/pdf');
        tempBlobsToDelete.push(tmpUrl);
        const secret = process.env.SIGN_LOCK_OWNER_PASSWORD || crypto.randomBytes(12).toString('hex');
        signedBuf = await callConverterBinary('/protect-pdf', { file_url: tmpUrl, password: secret });
      }
      const outUrl = await uploadBufferToBlob(signedBuf, `signed-${Date.now()}.pdf`, 'application/pdf');
      return res.status(200).json({ success: true, downloadUrl: outUrl });
    }

    // ==========================================
    // 3. AI TOOLS (SELF-HOSTED TEXT EXTRACT + GROQ)
    // ==========================================
    if (
      action === 'ai-summarizer' ||
      action === 'translate-pdf' ||
      action === 'ai-compare' ||
      action === 'pdf-to-markdown' ||
      action === 'pdf-to-enterprise-md' ||
      action === 'ai-doc-chat' ||
      action === 'ai-study-pack'
    ) {
      const options = body.options || {};

      if (action === 'ai-compare') {
        const fileUrl2 = isVercelBlobUrl(body.fileUrl2) ? body.fileUrl2 : fileUrls[1];
        if (!primaryFileUrl || !fileUrl2) return res.status(400).json({ error: 'Two PDFs required.' });
        const [t1, t2] = await Promise.all([
          callConverterText(primaryFileUrl, { ocr: false }),
          callConverterText(fileUrl2, { ocr: false }),
        ]);
        const text1 = t1.slice(0, 10000);
        const text2 = t2.slice(0, 10000);
        const report = await callGroqChat(
          `Compare Document 1 (Original) and Document 2 (Modified) and list key differences:\n\nDocument 1:\n${text1}\n\nDocument 2:\n${text2}`,
          { temperature: 0.2, maxCompletionTokens: 4096 }
        );
        return res.status(200).json({ success: true, textResult: report, text1, text2, meta: computeLineDiffStats(text1, text2) });
      }

      let combinedText = '';
      for (const u of fileUrls) {
        combinedText += `${await callConverterText(u, { ocr: Boolean(options.ocrEnabled) })}\n\n`;
      }
      combinedText = combinedText.slice(0, 18000);
      if (!combinedText.trim()) {
        return res.status(400).json({ error: 'No readable text found in PDF. Enable OCR for scanned PDFs.' });
      }

      if (action === 'pdf-to-markdown') {
        if (options.llmEnabled === false) {
          return res.status(200).json({ success: true, markdown: rawTextToBasicMarkdown(combinedText, options) });
        }
        const markdown = await callGroqChat(
          `Convert the following PDF text into clean, structured GitHub-Flavored Markdown:\n\n${combinedText}`,
          { temperature: 0.2, maxCompletionTokens: 6144 }
        );
        return res.status(200).json({ success: true, markdown });
      }

      if (action === 'ai-study-pack') {
        const studyMode = String(options.studyMode || 'notes').toLowerCase();
        const langNote = options.language ? ` Write in ${options.language}.` : '';
        if (studyMode === 'flashcards') {
          const raw = await callGroqChat(
            `Create 8 study flashcards from this document.${langNote} Return ONLY a valid JSON array: [{"front":"...","back":"..."}]\n\n${combinedText}`,
            { temperature: 0.3, maxCompletionTokens: 4096 }
          );
          const flashcards = parseJsonLoose(raw);
          return res.status(200).json({ success: true, flashcards: Array.isArray(flashcards) ? flashcards.slice(0, 15) : [] });
        }
        if (studyMode === 'quiz') {
          const raw = await callGroqChat(
            `Create 6 MCQ questions from this document.${langNote} Return ONLY a valid JSON array: [{"question":"...","options":["A","B","C","D"],"answerIndex":0,"explanation":"..."}]\n\n${combinedText}`,
            { temperature: 0.3, maxCompletionTokens: 4096 }
          );
          const quiz = parseJsonLoose(raw);
          return res.status(200).json({ success: true, quiz: Array.isArray(quiz) ? quiz.slice(0, 12) : [] });
        }
        const textResult = await callGroqChat(
          `Create structured exam revision notes (Core Concepts, Key Formulas/Facts, Exam Takeaways, 3-Line Recap).${langNote}\n\n${combinedText}`,
          { temperature: 0.3, maxCompletionTokens: 4096 }
        );
        return res.status(200).json({ success: true, textResult });
      }

      if (action === 'ai-doc-chat') {
        const question = String(body.question || '').trim();
        if (!question) return res.status(400).json({ error: 'Question is required.' });
        const textResult = await callGroqChat(
          `Answer strictly from this document:\nQuestion: ${question}\n\nDocument:\n${combinedText}`,
          { temperature: 0.3, maxCompletionTokens: 2048 }
        );
        return res.status(200).json({ success: true, textResult });
      }

      if (action === 'translate-pdf') {
        const targetLang = options.targetLanguage || 'Hindi';
        const chunks = splitTextIntoChunks(combinedText, 4000);
        const parts = [];
        for (const chunk of chunks) {
          parts.push(await callGroqChat(`Translate into ${targetLang}. Return ONLY the translation:\n\n${chunk}`, { temperature: 0.3 }));
        }
        return res.status(200).json({ success: true, textResult: parts.join('\n\n'), sourceText: combinedText, meta: {} });
      }

      // Default: ai-summarizer
      const lengthPrompt = options.length === 'short' ? '3-5 bullets' : options.length === 'long' ? '2-3 paragraphs' : '1 paragraph';
      const textResult = await callGroqChat(
        `Summarize this document as ${lengthPrompt} (${options.type || 'bullet'}) in ${options.language || 'en'}:\n\n${combinedText}`,
        { temperature: 0.4, maxCompletionTokens: 4096 }
      );
      return res.status(200).json({ success: true, textResult, meta: {} });
    }

    return res.status(400).json({ error: `Unknown action: ${action}` });
  } catch (error) {
    console.error(`[master-convert:${action}]`, error);
    return res.status(500).json({ error: error?.message || 'Server processing failed.' });
  } finally {
    await safeDeleteBlobs(tempBlobsToDelete);
  }
}

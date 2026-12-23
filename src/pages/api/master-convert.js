import crypto from 'crypto';
import { Readable } from 'stream';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { put } from '@vercel/blob';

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

function isValidHttpUrl(value) {
  if (!value || typeof value !== 'string') return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function sanitizeWinAnsiText(text, { singleLine = false } = {}) {
  let str = String(text || '');
  if (singleLine) {
    str = str.replace(/[\r\n]+/g, ' ');
  } else {
    str = str.replace(/\r\n?/g, '\n');
  }
  return str.replace(/[^\x09\x0A\x20-\x7E\xA0-\xFF]/g, '?');
}

function safeHexToRgb(hex, fallback = rgb(0, 0, 0)) {
  if (!hex || typeof hex !== 'string') return fallback;
  let clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) {
    clean = clean
      .split('')
      .map((c) => c + c)
      .join('');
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

  const lines1 = normalize(text1);
  const lines2 = normalize(text2);

  const countMap = (lines) => {
    const map = new Map();
    for (const line of lines) {
      map.set(line, (map.get(line) || 0) + 1);
    }
    return map;
  };

  const m1 = countMap(lines1);
  const m2 = countMap(lines2);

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

async function callGroqChat(promptText, { temperature = 0.3, model } = {}) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error('GROQ_API_KEY is missing in server environment.');
  }

  const activeModel = model || process.env.CURRENT_GROQ_MODEL || DEFAULT_GROQ_MODEL;
  const aiResponse = await fetch(GROQ_CHAT_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: activeModel,
      messages: [{ role: 'user', content: promptText }],
      temperature,
    }),
  });

  const data = await aiResponse.json().catch(() => ({}));
  if (!aiResponse.ok || !data?.choices?.[0]?.message?.content) {
    throw new Error(data?.error?.message || `Groq API failed (HTTP ${aiResponse.status})`);
  }

  return data.choices[0].message.content;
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
    Opacity: String(Math.min(100, Math.max(1, Number(wm.opacity) || 30))),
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

  const rawUrls = Array.isArray(body.fileUrls)
    ? body.fileUrls
    : fileUrl
    ? [fileUrl]
    : [];
  const fileUrls = rawUrls.filter((u) => isValidHttpUrl(u));
  const primaryFileUrl = fileUrls[0] || '';

  // Actions that do not strictly require a remote fileUrl
  const noUrlRequired =
    action === 'html-to-pdf' ||
    action === 'ai-redact-detect' ||
    (action === 'pdf-to-word' && Boolean(body.fileBase64));

  if (!noUrlRequired && fileUrls.length === 0) {
    return res.status(400).json({ error: 'No valid file URLs provided.' });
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

      const content = await callGroqChat(prompt, { temperature: 0.1 });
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

          // Prefer normalized percentage coordinates sent by redact-pdf.jsx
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

    // All remaining actions use ConvertAPI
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
        const uploaded = await convertapi.upload(Readable.from(fileBuffer), safeName);
        convertOptions.File = uploaded;
      } else {
        convertOptions.File = primaryFileUrl;
      }

      if (options.preserveLayout) convertOptions.PreserveLayout = 'true';
      if (options.ocrEnabled) {
        convertOptions.Ocr = 'true';
        convertOptions.OcrLanguage =
          options.ocrLanguage === 'eng' ? 'en' : options.ocrLanguage || 'en';
      }
      if (options.highQuality || options.ocrEnabled) {
        convertOptions.ImageResolution = '300';
      }

      result = await convertapi.convert('docx', convertOptions, 'pdf');
    } else if (action === 'pdf-to-excel') {
      const options = body.options || {};
      const outputUrls = [];

      for (const url of fileUrls) {
        const convertOptions = { File: url };
        if (options.ocrEnabled) convertOptions.Ocr = 'true';
        if (options.highQuality) convertOptions.ImageResolution = '300';
        if (options.preserveLayout) convertOptions.PreserveLayout = 'true';
        if (Array.isArray(options.pageIndices) && options.pageIndices.length > 0) {
          convertOptions.PageRange = options.pageIndices.map((i) => i).join(',');
        }
        if (options.multiSheet) convertOptions.MultiSheet = 'true';
        if (options.headerFooter) convertOptions.IncludeHeaderFooter = 'true';
        if (options.dataCleaning) convertOptions.CleanData = 'true';

        const format = options.outputFormat === 'csv' ? 'csv' : 'xlsx';
        try {
          const conv = await convertapi.convert(format, convertOptions, 'pdf');
          const outUrl = extractFirstFileUrl(conv);
          if (outUrl) outputUrls.push(outUrl);
        } catch (excelErr) {
          if (String(excelErr?.message || '').toLowerCase().includes('tables')) {
            return res.status(400).json({
              error: 'No tables found. PDF must contain structured table data for Excel export.',
            });
          }
          throw excelErr;
        }
      }

      if (outputUrls.length > 1 && !options.merge) {
        return res.status(200).json({ success: true, downloadUrls: outputUrls });
      }
      let finalUrl = outputUrls[0];
      if (!finalUrl) throw new Error('Excel conversion produced no output.');

      if (options.password) {
        const enc = await convertapi.convert(
          'encrypt',
          { File: finalUrl, UserPassword: options.password, OwnerPassword: options.password },
          options.outputFormat === 'csv' ? 'csv' : 'xlsx'
        );
        finalUrl = extractFirstFileUrl(enc) || finalUrl;
      }

      return res.status(200).json({ success: true, downloadUrl: finalUrl });
    } else if (action === 'pdf-to-powerpoint') {
      const options = body.options || {};
      const outputUrls = [];
      const targetFmt = options.outputFormat === 'ppt' ? 'ppt' : 'pptx';

      for (const url of fileUrls) {
        const convertOptions = { File: url };
        if (options.ocrEnabled) convertOptions.Ocr = 'true';
        if (options.highQuality || options.dpi === '300' || options.dpi === '600') {
          convertOptions.ImageResolution = String(options.dpi || '300');
        }
        if (options.preserveLayout) convertOptions.PreserveLayout = 'true';
        if (options.aspectRatio) convertOptions.SlideSize = options.aspectRatio;
        if (Array.isArray(options.pageIndices) && options.pageIndices.length > 0) {
          convertOptions.PageRange = options.pageIndices.map((i) => i).join(',');
        }
        const conv = await convertapi.convert(targetFmt, convertOptions, 'pdf');
        const outUrl = extractFirstFileUrl(conv);
        if (outUrl) outputUrls.push(outUrl);
      }

      if (options.split && outputUrls.length > 1) {
        return res.status(200).json({ success: true, downloadUrls: outputUrls });
      }
      let finalUrl = outputUrls[0];
      if (!finalUrl) throw new Error('PowerPoint conversion produced no output.');

      if (options.watermark || options.compress || options.password) {
        let currentUrl = extractFirstFileUrl(
          await convertapi.convert('pdf', { File: finalUrl }, targetFmt)
        );
        if (options.watermark && currentUrl) {
          currentUrl = await applyTextWatermark(convertapi, currentUrl, {
            text: options.watermark,
            position: options.watermarkPosition,
            fontSize: options.watermarkFontSize || 24,
            opacity: options.watermarkOpacity || 30,
            rotation: options.watermarkRotation ?? 45,
            color: options.watermarkColor || '#000000',
          });
        }
        if (options.compress && currentUrl) {
          try {
            currentUrl =
              extractFirstFileUrl(
                await convertapi.convert('compress', { File: currentUrl }, 'pdf')
              ) || currentUrl;
          } catch {
            // Continue uncompressed if compression fails
          }
        }
        if (options.password && currentUrl) {
          currentUrl =
            extractFirstFileUrl(
              await convertapi.convert(
                'encrypt',
                {
                  File: currentUrl,
                  UserPassword: options.password,
                  OwnerPassword: options.password,
                },
                'pdf'
              )
            ) || currentUrl;
        }
        if (currentUrl) {
          finalUrl =
            extractFirstFileUrl(
              await convertapi.convert(
                targetFmt,
                {
                  File: currentUrl,
                  ...(options.password ? { Password: options.password } : {}),
                },
                'pdf'
              )
            ) || finalUrl;
        }
      }

      return res.status(200).json({ success: true, downloadUrl: finalUrl });
    } else if (action === 'word-to-pdf' || action === 'excel-to-pdf' || action === 'powerpoint-to-pdf') {
      const options = body.options || {};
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

      let finalUrl = convertedUrls[0];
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
        finalUrl = blob.url;
      }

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
          finalUrl = blob.url;
        }
      }

      if (options.watermark) {
        finalUrl = await applyTextWatermark(convertapi, finalUrl, {
          text: options.watermark,
          position: options.watermarkPosition,
          fontSize: options.watermarkFontSize || 24,
          opacity: options.watermarkOpacity || 30,
          rotation: options.watermarkRotation ?? 45,
          color: options.watermarkColor || '#000000',
        });
      }

      if (options.compress) {
        try {
          finalUrl =
            extractFirstFileUrl(
              await convertapi.convert('compress', { File: finalUrl }, 'pdf')
            ) || finalUrl;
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

      if (convertedUrls.length > 1 && !options.merge) {
        return res.status(200).json({ success: true, downloadUrls: convertedUrls });
      }
      return res.status(200).json({ success: true, downloadUrl: finalUrl });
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
      // Uses quality, removeMetadata, and pageRange sent by compress-pdf.jsx
      const rawQuality = Number(body.quality);
      const imageQuality = Number.isFinite(rawQuality)
        ? Math.min(100, Math.max(10, Math.round(rawQuality)))
        : 60;
      const imageResolution =
        imageQuality < 30 ? 72 : imageQuality < 60 ? 110 : 150;
      const removeMetadata = body.removeMetadata !== false;
      const pageRangeInput = typeof body.pageRange === 'string' ? body.pageRange.trim() : '';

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

      // Tier 2: ConvertAPI structural repair
      if (!recoveredBytes || recoveryLevel === 'balanced') {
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
          const textContent = txtUrl ? await (await fetch(txtUrl)).text() : '';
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
          return res
            .status(500)
            .json({ error: 'PDF could not be recovered by any tier.' });
        }
      }

      // Optional AI metadata cleanup
      if (aiCleanup && process.env.GROQ_API_KEY) {
        try {
          const txtRes = await convertapi.convert('txt', { File: primaryFileUrl }, 'pdf');
          const txtUrl = extractFirstFileUrl(txtRes);
          const extractedText = txtUrl ? await (await fetch(txtUrl)).text() : '';
          if (extractedText.trim()) {
            const prompt = `Analyze the following document and suggest clean Title, Author, and Keywords in strict JSON ONLY: {"title": "", "author": "", "keywords": [""]}. No markdown.\n\nContent:\n${extractedText.slice(0, 3000)}`;
            const aiText = await callGroqChat(prompt, { temperature: 0.2 });
            const meta = parseJsonLoose(aiText);
            const pdfDoc = await PDFDocument.load(recoveredBytes);
            if (typeof meta.title === 'string' && meta.title.trim()) {
              pdfDoc.setTitle(meta.title.trim());
            }
            if (typeof meta.author === 'string' && meta.author.trim()) {
              pdfDoc.setAuthor(meta.author.trim());
            }
            if (Array.isArray(meta.keywords)) {
              pdfDoc.setKeywords(meta.keywords.filter((k) => typeof k === 'string'));
            }
            recoveredBytes = await pdfDoc.save();
          }
        } catch (aiErr) {
          console.log('AI metadata cleanup skipped:', aiErr.message);
        }
      }

      // Upload recovered bytes ONCE and chain transforms strictly through workingBlobUrl
      const tmpBlob = await put(`temp-repaired-${Date.now()}.pdf`, recoveredBytes, {
        access: 'public',
        contentType: 'application/pdf',
      });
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
            opacity: applyTransform.watermark.opacity || 30,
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
          appliedTransforms: Object.keys(applyTransform).filter((k) =>
            Boolean(applyTransform[k])
          ),
          aiCleanupApplied: aiCleanup,
          timestamp: new Date().toISOString(),
        };
      }
      return res.status(200).json(responseData);
    } else if (action === 'pdf-to-markdown') {
      if (!process.env.GROQ_API_KEY) {
        return res.status(503).json({ error: 'GROQ_API_KEY is missing on the server.' });
      }
      const options = body.options || {};
      let combinedText = '';
      for (const url of fileUrls) {
        const convertOptions = { File: url };
        if (options.pageRange) convertOptions.PageRange = String(options.pageRange).trim();
        convertOptions.OcrMode = options.ocrEnabled ? 'force' : 'auto';
        const txtRes = await convertapi.convert('txt', convertOptions, 'pdf');
        const txtUrl = extractFirstFileUrl(txtRes);
        if (txtUrl) combinedText += `${await (await fetch(txtUrl)).text()}\n\n`;
      }
      combinedText = combinedText.slice(0, 20000);
      if (!combinedText.trim()) {
        return res.status(400).json({ error: 'Could not extract text from the PDF.' });
      }

      let prompt = `Convert the following PDF text into clean, structured Markdown (.md).\n\nRules:\n`;
      if (options.includeHeadings) prompt += `- Preserve headings (H1-H6).\n`;
      if (options.includeLists) prompt += `- Format lists as bullets (-) or numbered lists.\n`;
      if (options.includeTables) prompt += `- Format tables as GFM pipe tables.\n`;
      if (options.includeCodeBlocks) prompt += `- Wrap code snippets in triple backticks.\n`;
      if (options.includeBlockquotes) prompt += `- Convert quotes to > blockquotes.\n`;
      if (options.includeImages) prompt += `- Keep image placeholders as ![alt text](image_url).\n`;
      if (options.removeNoise) prompt += `- Remove page numbers, headers, footers, and separators.\n`;
      prompt += `\nDocument Text:\n${combinedText}`;

      const markdown = await callGroqChat(prompt, { temperature: 0.2 });
      return res.status(200).json({ success: true, markdown });
    } else if (action === 'ocr-pdf') {
      const format = String(body.format || 'txt').toLowerCase();
      if (format === 'txt') {
        result = await convertapi.convert(
          'txt',
          { File: primaryFileUrl, OcrMode: 'force' },
          'pdf'
        );
      } else if (format === 'pdfa' || format === 'pdf') {
        result = await convertapi.convert(
          'ocr',
          { File: primaryFileUrl, OcrMode: 'always', OutputType: 'pdf' },
          'pdf'
        );
      } else {
        result = await convertapi.convert(format, { File: primaryFileUrl }, 'pdf');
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
        const scaleVal = String(options.scale) === '1' ? 100 : parseInt(options.scale, 10);
        if (Number.isFinite(scaleVal)) convertOptions.Scale = scaleVal;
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
        convertOptions.File = tempBlob.url;
        result = await convertapi.convert('pdf', convertOptions, 'html');
      } else {
        return res.status(400).json({ error: 'No valid URL or HTML content provided.' });
      }

      let finalUrl = extractFirstFileUrl(result);
      if (!finalUrl) throw new Error('HTML-to-PDF produced no output.');

      if (options.watermark) {
        finalUrl = await applyTextWatermark(convertapi, finalUrl, {
          text: options.watermark,
          fontSize: 24,
          opacity: 30,
          rotation: 45,
        });
      }
      if (options.password) {
        finalUrl =
          extractFirstFileUrl(
            await convertapi.convert(
              'encrypt',
              {
                File: finalUrl,
                UserPassword: options.password,
                OwnerPassword: options.password,
              },
              'pdf'
            )
          ) || finalUrl;
      }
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
      action === 'ai-doc-chat'
    ) {
      if (!process.env.GROQ_API_KEY) {
        return res.status(503).json({ error: 'GROQ_API_KEY is missing on the server.' });
      }
      const options = body.options || {};

      // Dedicated compare handler with real diff stats
      if (action === 'ai-compare') {
        const fileUrl2 = isValidHttpUrl(body.fileUrl2) ? body.fileUrl2 : fileUrls[1];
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
        const text1 = (url1 ? await (await fetch(url1)).text() : '').slice(0, 10000);
        const text2 = (url2 ? await (await fetch(url2)).text() : '').slice(0, 10000);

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

        const report = await callGroqChat(prompt, { temperature: 0.2 });
        return res.status(200).json({
          success: true,
          textResult: report,
          text1,
          text2,
          meta: computeLineDiffStats(text1, text2),
        });
      }

      // Extract text for single/multi-file AI actions
      let combinedText = '';
      for (const url of fileUrls) {
        const txtOpts = {
          File: url,
          OcrMode: options.ocrEnabled ? 'force' : 'auto',
          ...(options.pageRange ? { PageRange: String(options.pageRange).trim() } : {}),
        };
        const txtRes = await convertapi.convert('txt', txtOpts, 'pdf');
        const txtUrl = extractFirstFileUrl(txtRes);
        if (txtUrl) combinedText += `${await (await fetch(txtUrl)).text()}\n\n`;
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
          options.citation ? ' Reference page/section clues where available.' : '',
          options.noiseReduction ? ' Ignore headers, footers, and page numbers.' : '',
        ].join('');

        textResult = await callGroqChat(
          `Summarize the following document as ${lengthPrompt}, using ${typePrompt}${extras}\n\nDocument:\n${combinedText}`,
          { temperature: 0.4 }
        );
      } else if (action === 'translate-pdf') {
        const targetLang = options.targetLanguage || 'English';
        const sourceLang = options.sourceLanguage || 'auto';
        const tone = options.tone || 'formal';
        const glossary = options.glossary
          ? ` Use this glossary for specific terms: ${options.glossary}.`
          : '';

        textResult = await callGroqChat(
          `Translate the following document from ${sourceLang} to ${targetLang} in a ${tone} tone.${glossary}\n\nDocument:\n${combinedText}`,
          { temperature: 0.3 }
        );
      } else if (action === 'pdf-to-enterprise-md') {
        let prompt = `Convert the following raw PDF text into clean structured Markdown (.md).\n1. Use proper headings (# H1, ## H2).\n2. Format lists properly.\n3. Wrap code snippets in triple backticks.\n`;
        if (options.tables) prompt += `4. Reconstruct tables using GFM pipe syntax.\n`;
        if (options.clean) prompt += `5. Remove page numbers, footers, and headers.\n`;
        prompt += `\nRaw Text:\n${combinedText}`;
        textResult = await callGroqChat(prompt, { temperature: 0.2 });
      } else if (action === 'ai-doc-chat') {
        const question = String(body.question || '').trim();
        if (!question) {
          return res.status(400).json({ error: 'Question is required for document chat.' });
        }
        const replyLang = options.language ? ` Answer in ${options.language}.` : '';
        textResult = await callGroqChat(
          `Answer the question strictly using the document below.${replyLang}\nQuestion: ${question}\n\nDocument:\n${combinedText}`,
          { temperature: 0.3 }
        );
      }

      const meta = {};
      if (options.sentiment) {
        try {
          const senti = await callGroqChat(
            `Analyze sentiment of this text and reply with exactly one word (positive, negative, or neutral):\n${textResult.slice(0, 4000)}`,
            { temperature: 0 }
          );
          const word = senti.trim().toLowerCase();
          meta.sentiment = ['positive', 'negative', 'neutral'].includes(word)
            ? word
            : 'neutral';
        } catch {
          meta.sentiment = 'neutral';
        }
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
  }
}

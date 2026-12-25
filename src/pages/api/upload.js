import { handleUpload } from '@vercel/blob/client';

const MAX_UPLOAD_BYTES = 100 * 1024 * 1024; // 100 MB
const TOKEN_TTL_MS = 5 * 60 * 1000; // 5 minutes

// Strict MIME whitelist covering all MasterPdf tools (blocks HTML/JS/SVG/EXE uploads)
const ALLOWED_CONTENT_TYPES = [
  'application/pdf',
  // Word
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  // Excel
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  // PowerPoint
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  // Images (JPG to PDF, OCR Image, Merge Image)
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/bmp',
  'image/tiff',
];

const ALLOWED_EXTENSIONS = new Set([
  'pdf',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'ppt',
  'pptx',
  'jpg',
  'jpeg',
  'png',
  'webp',
  'gif',
  'bmp',
  'tiff',
  'tif',
]);

// Lightweight per-instance IP rate limiter (30 upload tokens / minute / IP)
const RATE_WINDOW_MS = 60 * 1000;
const RATE_MAX_REQUESTS = 30;
const ipHits = new Map();

function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function isRateLimited(ip) {
  const now = Date.now();
  const entry = ipHits.get(ip);

  if (!entry || now > entry.resetAt) {
    ipHits.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    // Prevent unbounded map growth
    if (ipHits.size > 2000) {
      for (const [k, v] of ipHits.entries()) {
        if (now > v.resetAt) ipHits.delete(k);
      }
    }
    return false;
  }

  entry.count += 1;
  return entry.count > RATE_MAX_REQUESTS;
}

function validatePathname(pathname) {
  if (!pathname || typeof pathname !== 'string') {
    throw new Error('Invalid file name.');
  }
  const cleanName = pathname.split('/').pop()?.trim() || '';
  if (!cleanName || cleanName.includes('..') || cleanName.length > 200) {
    throw new Error('Unsafe or invalid file name.');
  }
  const parts = cleanName.split('.');
  const ext = parts.length > 1 ? parts.pop().toLowerCase() : '';
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    throw new Error(
      `Unsupported file extension ".${ext || 'unknown'}". Only PDF, Office documents, and standard images are allowed.`
    );
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let body;
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  } catch {
    return res.status(400).json({ error: 'Invalid JSON request body.' });
  }

  if (!body || typeof body !== 'object') {
    return res.status(400).json({ error: 'Missing upload payload.' });
  }

  // Apply rate limit only to client token requests (never block Vercel completion webhooks)
  if (body.type === 'blob.generate-client-token') {
    const ip = getClientIp(req);
    if (isRateLimited(ip)) {
      return res.status(429).json({
        error: 'Too many upload requests. Please wait a minute and try again.',
      });
    }
  }

  try {
    const jsonResponse = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        validatePathname(pathname);

        return {
          allowedContentTypes: ALLOWED_CONTENT_TYPES,
          maximumSizeInBytes: MAX_UPLOAD_BYTES,
          addRandomSuffix: true,
          validUntil: Date.now() + TOKEN_TTL_MS,
        };
      },
      onUploadCompleted: async ({ blob }) => {
        // Minimal safe audit log (avoid logging sensitive query strings or tokens)
        console.log('[blob-upload-completed]', {
          pathname: blob.pathname,
          contentType: blob.contentType,
        });
      },
    });

    return res.status(200).json(jsonResponse);
  } catch (error) {
    console.error('[api/upload]', error?.message || error);
    return res.status(400).json({
      error: error?.message || 'File upload authorization failed.',
    });
  }
}

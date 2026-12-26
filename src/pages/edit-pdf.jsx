import React, { useState, useRef, useEffect, useCallback } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/router';
import ChainActions from '../components/ChainActions';
import { consumeChainFile } from '../lib/toolChain';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { Rnd } from 'react-rnd';
import {
  UploadCloud,
  X,
  Edit3,
  Type,
  Image as ImageIcon,
  PenTool,
  Download,
  Settings,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Palette,
  FileText,
  Monitor,
  ZoomIn,
  ZoomOut,
  Save,
  Square,
  Circle,
  Highlighter,
  ShieldCheck,
  Upload,
  Stamp,
  Bold,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  Loader2,
  Lock,
  Layers,
  FileSignature,
  RotateCcw,
  ScanText,
  Info,
  Check,
} from 'lucide-react';

// Dynamic imports prevent SSR DOMMatrix/window errors in Next.js Pages Router
const Document = dynamic(
  () => import('react-pdf').then((mod) => mod.Document),
  { ssr: false }
);
const Page = dynamic(
  () => import('react-pdf').then((mod) => mod.Page),
  { ssr: false }
);

const PAGE_URL = 'https://pdftools.suhelansari.tech/edit-pdf';

const SIGNATURE_FONTS = [
  'Brush Script MT',
  'Caveat',
  'Dancing Script',
  'Pacifico',
  'Satisfy',
  'Homemade Apple',
  'Sacramento',
  'Yellowtail',
  'Parisienne',
  'Bad Script',
  'Tangerine',
  'Alex Brush',
  'Allura',
  'Cookie',
  'Courgette',
  'Grand Hotel',
  'Kaushan Script',
  'Kalam',
  'Indie Flower',
  'Patrick Hand',
  'Handlee',
];

const HIGHLIGHT_COLORS = [
  { hex: '#FDE047', name: 'Yellow' },
  { hex: '#86EFAC', name: 'Green' },
  { hex: '#93C5FD', name: 'Blue' },
  { hex: '#FCA5A5', name: 'Red' },
  { hex: '#F9A8D4', name: 'Pink' },
  { hex: '#D8B4FE', name: 'Purple' },
];

const TEXT_COLORS = [
  '#E5322D',
  '#000000',
  '#1F2937',
  '#1E3A8A',
  '#065F46',
  '#D97706',
  '#FFFFFF',
];

const CSS_FONT_MAP = {
  helvetica: 'Helvetica, Arial, sans-serif',
  times: '"Times New Roman", Times, Georgia, serif',
  courier: '"Courier New", Courier, monospace',
};

const FAQS = [
  {
    q: 'Can I click directly on existing PDF text to edit it?',
    a: 'Yes. Switch to Edit Existing Text mode, click any detected text line on the page, and type your replacement right in place. MasterPdf automatically samples the surrounding background and ink color and matches the closest standard font family, size, bold, and italic style.',
  },
  {
    q: 'Does in-browser editing structurally delete old text from the PDF stream?',
    a: 'Because the editor runs purely in your browser with pdf-lib, edits visually mask the original text spot with the matched page background and draw your replacement text cleanly on top. For permanent removal of sensitive data, use Redact PDF; for heavy multi-paragraph reflow, convert via PDF to Word and back.',
  },
  {
    q: 'Why can’t I click text in a scanned PDF?',
    a: 'Scanned PDFs store flat page images instead of a selectable text layer. Run OCR PDF first, or use the Add Text / Cover Box tools manually.',
  },
  {
    q: 'Are my PDF files uploaded to a server when I edit them?',
    a: 'No. Everything in Edit PDF runs locally inside your browser memory using pdf-lib and react-pdf.',
  },
];

const RELATED_TOOLS = [
  {
    name: 'PDF to Word',
    href: '/pdf-to-word',
    desc: 'Best for heavy paragraph editing and layout reflow.',
    icon: FileText,
    color: 'text-blue-600',
  },
  {
    name: 'OCR PDF',
    href: '/ocr-pdf',
    desc: 'Extract text from scanned image-only PDFs.',
    icon: ScanText,
    color: 'text-blue-600',
  },
  {
    name: 'Sign PDF',
    href: '/sign-pdf',
    desc: 'Dedicated e-signature workflow with stamps and fields.',
    icon: FileSignature,
    color: 'text-blue-700',
  },
  {
    name: 'Redact PDF',
    href: '/redact-pdf',
    desc: 'Search and cover sensitive personal data.',
    icon: ShieldCheck,
    color: 'text-gray-800',
  },
  {
    name: 'Protect PDF',
    href: '/protect-pdf',
    desc: 'Encrypt your edited PDF with a password.',
    icon: Lock,
    color: 'text-blue-800',
  },
  {
    name: 'Organize PDF',
    href: '/organize-pdf',
    desc: 'Reorder or remove pages before or after editing.',
    icon: Layers,
    color: 'text-orange-700',
  },
];

const JSON_LD_SCHEMA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'SoftwareApplication',
      name: 'MasterPdf Online PDF Editor',
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any (Web Browser)',
      url: PAGE_URL,
      description:
        'Free browser-based PDF editor with click-to-edit existing text replacement, auto background color matching, images, highlights, shapes, drawings, and signatures.',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
      publisher: {
        '@type': 'Organization',
        name: 'MasterPdf',
        url: 'https://pdftools.suhelansari.tech',
      },
    },
    {
      '@type': 'FAQPage',
      mainEntity: FAQS.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.a,
        },
      })),
    },
  ],
};

function sanitizeFileName(name = 'document.pdf') {
  const cleaned = String(name)
    .replace(/\s+/g, '_')
    .replace(/[^a-zA-Z0-9._-]/g, '');
  return cleaned || 'document.pdf';
}

function multiplyTransform(m1, m2) {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

function rgbToHex(r, g, b) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
  );
}

function median(arr) {
  if (!arr.length) return 255;
  const sorted = [...arr].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function hexToRgb(hex) {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || '');
  if (!match) return rgb(0, 0, 0);
  return rgb(
    parseInt(match[1], 16) / 255,
    parseInt(match[2], 16) / 255,
    parseInt(match[3], 16) / 255
  );
}

function detectFontStyle(fontName = '', styleFamily = '') {
  const combined = `${fontName} ${styleFamily}`.toLowerCase();
  const isBold =
    /bold|black|heavy|semibold|demi|extrabold|medi\b|[-_,\s]b\b/.test(combined);
  const isItalic = /italic|oblique|slant|[-_,\s]i\b/.test(combined);
  let fontFamily = 'helvetica';
  if (/courier|mono|consolas|menlo|fixed|lucidaconsole/.test(combined)) {
    fontFamily = 'courier';
  } else if (/times|serif|georgia|garamond|cambria|palatino|minion/.test(combined)) {
    fontFamily = 'times';
  }
  return { fontFamily, isBold, isItalic };
}

// Samples the dominant opaque background color *inside* the text bounding box
// (avoids hitting white page margins outside tight table cells/headers and skips unpainted canvas pixels)
function sampleColorsFromCanvas(canvas, box, unscaledW, unscaledH) {
  const fallback = { bgColor: '#ffffff', color: '#111827', sampled: false };
  if (!canvas || !canvas.width || !canvas.height || !unscaledW || !unscaledH) {
    return fallback;
  }

  try {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return fallback;

    const sx = canvas.width / unscaledW;
    const sy = canvas.height / unscaledH;

    const x0 = Math.max(0, Math.min(canvas.width - 1, Math.floor(box.x * sx)));
    const y0 = Math.max(0, Math.min(canvas.height - 1, Math.floor(box.y * sy)));
    const x1 = Math.max(x0 + 1, Math.min(canvas.width, Math.ceil((box.x + box.width) * sx)));
    const y1 = Math.max(y0 + 1, Math.min(canvas.height, Math.ceil((box.y + box.height) * sy)));
    const rw = Math.max(1, x1 - x0);
    const rh = Math.max(1, y1 - y0);

    const imgData = ctx.getImageData(x0, y0, rw, rh).data;
    const bgBuckets = {};
    const opaquePixels = [];

    const stepX = Math.max(1, Math.floor(rw / 24));
    const stepY = Math.max(1, Math.floor(rh / 12));

    for (let py = 0; py < rh; py += stepY) {
      for (let px = 0; px < rw; px += stepX) {
        const i = (py * rw + px) * 4;
        if (imgData[i + 3] < 200) continue; // skip transparent / unpainted pixels
        const r = imgData[i];
        const g = imgData[i + 1];
        const b = imgData[i + 2];
        opaquePixels.push([r, g, b]);

        // Quantize into 8-level buckets; background dominates ~80-85% of a text box
        const key = `${r >> 3},${g >> 3},${b >> 3}`;
        if (!bgBuckets[key]) bgBuckets[key] = { count: 0, r: 0, g: 0, b: 0 };
        bgBuckets[key].count += 1;
        bgBuckets[key].r += r;
        bgBuckets[key].g += g;
        bgBuckets[key].b += b;
      }
    }

    if (opaquePixels.length === 0) return fallback;

    let bestBucket = null;
    for (const key of Object.keys(bgBuckets)) {
      if (!bestBucket || bgBuckets[key].count > bestBucket.count) {
        bestBucket = bgBuckets[key];
      }
    }

    const bgR = bestBucket.r / bestBucket.count;
    const bgG = bestBucket.g / bestBucket.count;
    const bgB = bestBucket.b / bestBucket.count;

    const inkCandidates = [];
    for (const [r, g, b] of opaquePixels) {
      const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
      if (dist > 45) inkCandidates.push({ r, g, b, dist });
    }

    let inkR = 17;
    let inkG = 24;
    let inkB = 39;
    if (inkCandidates.length > 0) {
      inkCandidates.sort((a, b) => b.dist - a.dist);
      const top = inkCandidates.slice(
        0,
        Math.max(1, Math.floor(inkCandidates.length * 0.25))
      );
      inkR = median(top.map((c) => c.r));
      inkG = median(top.map((c) => c.g));
      inkB = median(top.map((c) => c.b));
    }

    return {
      bgColor: rgbToHex(bgR, bgG, bgB),
      color: rgbToHex(inkR, inkG, inkB),
      sampled: true,
    };
  } catch {
    return fallback;
  }
}

async function extractPageTextRuns(pdfDocProxy, pageNum, fileIndex) {
  const page = await pdfDocProxy.getPage(pageNum);
  const viewport = page.getViewport({ scale: 1 });
  const textContent = await page.getTextContent();
  const styles = textContent.styles || {};

  const rawItems = [];
  textContent.items.forEach((item) => {
    if (!item.str || !item.str.trim()) return;
    const tx = multiplyTransform(viewport.transform, item.transform);
    const fontSize = Math.max(4, Math.hypot(tx[2], tx[3]) || item.height || 10);

    // Skip strongly rotated/vertical text runs so line grouping stays clean
    if (Math.abs(tx[1]) > fontSize * 0.35) return;

    const x = tx[4];
    const baselineY = tx[5];
    const width = Math.max(4, item.width || fontSize * item.str.length * 0.5);
    const styleObj = styles[item.fontName] || {};
    const styleInfo = detectFontStyle(item.fontName, styleObj.fontFamily);

    rawItems.push({
      str: item.str,
      x,
      baselineY,
      y: baselineY - fontSize * 0.9,
      width,
      height: fontSize * 1.24,
      fontSize,
      ...styleInfo,
    });
  });

  // Sort top-to-bottom, then left-to-right for smooth contiguous line grouping
  rawItems.sort((a, b) => {
    if (Math.abs(a.baselineY - b.baselineY) <= Math.max(2, a.fontSize * 0.28)) {
      return a.x - b.x;
    }
    return a.baselineY - b.baselineY;
  });

  const merged = [];
  for (const item of rawItems) {
    const prev = merged[merged.length - 1];
    if (prev) {
      const sameLine =
        Math.abs(prev.baselineY - item.baselineY) <=
        Math.max(2.2, Math.min(prev.fontSize, item.fontSize) * 0.3);
      const gap = item.x - (prev.x + prev.width);
      const closeEnough = gap >= -prev.fontSize * 0.5 && gap <= prev.fontSize * 1.3;
      const sameFont =
        prev.fontFamily === item.fontFamily &&
        prev.isBold === item.isBold &&
        prev.isItalic === item.isItalic &&
        Math.abs(prev.fontSize - item.fontSize) <= 1.5;

      if (sameLine && closeEnough && sameFont) {
        const needsSpace =
          gap > prev.fontSize * 0.18 &&
          !prev.text.endsWith(' ') &&
          !item.str.startsWith(' ');
        prev.text += (needsSpace ? ' ' : '') + item.str;
        prev.width = Math.max(prev.x + prev.width, item.x + item.width) - prev.x;
        prev.height = Math.max(prev.height, item.height);
        continue;
      }
    }

    merged.push({
      id: `txt-${fileIndex}-${pageNum}-${merged.length}`,
      text: item.str.trimEnd(),
      x: item.x,
      y: item.y,
      baselineY: item.baselineY,
      width: item.width,
      height: item.height,
      fontSize: item.fontSize,
      fontFamily: item.fontFamily,
      isBold: item.isBold,
      isItalic: item.isItalic,
    });
  }

  return {
    runs: merged,
    unscaledWidth: viewport.width,
    unscaledHeight: viewport.height,
  };
}

function sanitizeWinAnsiText(text) {
  let replaced = false;
  const safe = (text || '').replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, () => {
    replaced = true;
    return '?';
  });
  return { safe, replaced };
}

function wrapTextLines(text, maxWidth, font, fontSize) {
  const paragraphs = (text || '').replace(/\r/g, '').split('\n');
  const lines = [];
  const safeMaxWidth = Math.max(fontSize, maxWidth);

  for (const para of paragraphs) {
    if (!para) {
      lines.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let current = '';

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= safeMaxWidth || !current) {
        current = candidate;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function getCanvasPoint(e, canvas) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / Math.max(1, rect.width);
  const scaleY = canvas.height / Math.max(1, rect.height);
  const clientX = e.touches ? e.touches[0].clientX : e.clientX;
  const clientY = e.touches ? e.touches[0].clientY : e.clientY;
  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY,
  };
}

function dataUrlToPngDataUrl(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, img.naturalWidth || img.width);
      canvas.height = Math.max(1, img.naturalHeight || img.height);
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => reject(new Error('Could not decode uploaded image.'));
    img.src = dataUrl;
  });
}

async function embedImageDataUrl(pdfDoc, dataUrl) {
  if (!dataUrl) throw new Error('Image data is missing.');
  if (dataUrl.startsWith('data:image/png')) {
    const bytes = await fetch(dataUrl).then((r) => r.arrayBuffer());
    return pdfDoc.embedPng(bytes);
  }
  if (
    dataUrl.startsWith('data:image/jpeg') ||
    dataUrl.startsWith('data:image/jpg')
  ) {
    const bytes = await fetch(dataUrl).then((r) => r.arrayBuffer());
    return pdfDoc.embedJpg(bytes);
  }
  const pngUrl = await dataUrlToPngDataUrl(dataUrl);
  const bytes = await fetch(pngUrl).then((r) => r.arrayBuffer());
  return pdfDoc.embedPng(bytes);
}

function textToImageDataUrl(text, fontStyle, width, height, color) {
  const safeW = Math.max(40, Math.round(width));
  const safeH = Math.max(24, Math.round(height));
  const canvas = document.createElement('canvas');
  canvas.width = safeW * 2;
  canvas.height = safeH * 2;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);

  let fontSize = Math.min(40, Math.max(16, Math.round(safeH * 0.55)));
  ctx.font = `${fontSize}px "${fontStyle}", cursive, sans-serif`;
  const measured = ctx.measureText(text || '').width;
  if (measured > safeW - 16 && measured > 0) {
    fontSize = Math.max(12, Math.floor((fontSize * (safeW - 16)) / measured));
    ctx.font = `${fontSize}px "${fontStyle}", cursive, sans-serif`;
  }

  ctx.fillStyle = color || '#000000';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText(text || '', safeW / 2, safeH / 2);
  return canvas.toDataURL('image/png');
}

async function getStandardFont(pdfDoc, cache, family, isBold, isItalic) {
  const key = `${family}:${isBold ? 'b' : ''}${isItalic ? 'i' : ''}`;
  if (cache[key]) return cache[key];

  let enumName = StandardFonts.Helvetica;
  if (family === 'times') {
    if (isBold && isItalic) enumName = StandardFonts.TimesRomanBoldItalic;
    else if (isBold) enumName = StandardFonts.TimesRomanBold;
    else if (isItalic) enumName = StandardFonts.TimesRomanItalic;
    else enumName = StandardFonts.TimesRoman;
  } else if (family === 'courier') {
    if (isBold && isItalic) enumName = StandardFonts.CourierBoldOblique;
    else if (isBold) enumName = StandardFonts.CourierBold;
    else if (isItalic) enumName = StandardFonts.CourierOblique;
    else enumName = StandardFonts.Courier;
  } else {
    if (isBold && isItalic) enumName = StandardFonts.HelveticaBoldOblique;
    else if (isBold) enumName = StandardFonts.HelveticaBold;
    else if (isItalic) enumName = StandardFonts.HelveticaOblique;
    else enumName = StandardFonts.Helvetica;
  }

  cache[key] = await pdfDoc.embedFont(enumName);
  return cache[key];
}

export default function EditPdf() {
  const router = useRouter();
useEffect(() => {
  if (!router.isReady || router.query.chain !== '1') return;
  consumeChainFile().then((handoff) => {
    if (handoff?.file) addPdfFiles([handoff.file]);
  });
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [router.isReady, router.query.chain]);
  const [workerReady, setWorkerReady] = useState(false);

  const [files, setFiles] = useState([]);
  const [activeFileIndex, setActiveFileIndex] = useState(0);
  const activeFile = files[activeFileIndex] || null;
  const filesRef = useRef([]);
  const pageContainerRef = useRef(null);

  const [pdfDocProxy, setPdfDocProxy] = useState(null);
  const [numPages, setNumPages] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageMeta, setPageMeta] = useState({ width: 0, height: 0 });
  const [pageRendered, setPageRendered] = useState(false);
  const [zoom, setZoom] = useState(1.0);
  const [mobileView, setMobileView] = useState('pdf');
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  // Mode: 'editText' (click existing PDF text) | 'annotate' (drag/add overlays)
  const [editorMode, setEditorMode] = useState('editText');
  const [detectedRuns, setDetectedRuns] = useState([]);
  const [isScanningText, setIsScanningText] = useState(false);
  const [textEdits, setTextEdits] = useState([]);
  const [activeTextEditId, setActiveTextEditId] = useState(null);

  // Overlay elements state
  const [elements, setElements] = useState([]);
  const [activeElementId, setActiveElementId] = useState(null);

  // Global tool properties
  const [toolColor, setToolColor] = useState('#000000');
  const [boxBgColor, setBoxBgColor] = useState('#FFFFFF');
  const [boxBgEnabled, setBoxBgEnabled] = useState(true);
  const [highlightColor, setHighlightColor] = useState('#FDE047');
  const [textSize, setTextSize] = useState(14);
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [fontFamily, setFontFamily] = useState('helvetica');

  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [toast, setToast] = useState(null);
  const [step, setStep] = useState(1);

  // Exported PDF in-page preview state (avoids forced auto-download blocks)
  const [downloadUrl, setDownloadUrl] = useState('');
  const [downloadName, setDownloadName] = useState('');
  const [previewPages, setPreviewPages] = useState(null);
  const [previewWidth, setPreviewWidth] = useState(580);
  const downloadUrlRef = useRef('');

  // Signature / Stamp modal states
  const [showSignatureModal, setShowSignatureModal] = useState(false);
  const [hTab, setHTab] = useState('Signature');
  const [vTab, setVTab] = useState('Type');
  const [fullName, setFullName] = useState('');
  const [sigColor, setSigColor] = useState('#1E3A8A');
  const [selectedStyle, setSelectedStyle] = useState(1);
  const [drawnSignature, setDrawnSignature] = useState(null);
  const [hasDrawnInModal, setHasDrawnInModal] = useState(false);
  const [uploadedSig, setUploadedSig] = useState(null);
  const [uploadedStamp, setUploadedStamp] = useState(null);
  const [fontsLoaded, setFontsLoaded] = useState(false);

  // Freehand draw modal
  const sigCanvasRef = useRef(null);
  const drawCanvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [showDrawModal, setShowDrawModal] = useState(false);
  const [hasDrawnFreehand, setHasDrawnFreehand] = useState(false);

  const showToast = useCallback((msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  // Configure PDF.js worker strictly on the client
  useEffect(() => {
    let active = true;
    import('react-pdf')
      .then(({ pdfjs }) => {
        if (active && pdfjs?.GlobalWorkerOptions) {
          pdfjs.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
          setWorkerReady(true);
        }
      })
      .catch(() => {
        if (active) setWorkerReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Keep Step 4 preview width responsive for mobile & desktop screens
  useEffect(() => {
    const updatePreviewWidth = () => {
      if (typeof window === 'undefined') return;
      const maxW = Math.min(680, Math.max(260, window.innerWidth - 88));
      setPreviewWidth(maxW);
    };
    updatePreviewWidth();
    window.addEventListener('resize', updatePreviewWidth);
    return () => window.removeEventListener('resize', updatePreviewWidth);
  }, []);

  // Reset canvas-ready flag whenever page, file, zoom, or step changes
  useEffect(() => {
    setPageRendered(false);
  }, [currentPage, activeFileIndex, zoom, step]);

  // Lazy-load handwriting fonts only when Signature Modal opens
  useEffect(() => {
    if (!showSignatureModal || fontsLoaded) return;
    const linkId = 'masterpdf-sig-fonts';
    if (!document.getElementById(linkId)) {
      const link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Alex+Brush&family=Allura&family=Bad+Script&family=Caveat&family=Cookie&family=Courgette&family=Dancing+Script&family=Grand+Hotel&family=Handlee&family=Homemade+Apple&family=Indie+Flower&family=Kalam&family=Kaushan+Script&family=Pacifico&family=Parisienne&family=Patrick+Hand&family=Sacramento&family=Satisfy&family=Tangerine&family=Yellowtail&display=swap';
      document.head.appendChild(link);
    }
    setFontsLoaded(true);
  }, [showSignatureModal, fontsLoaded]);

  useEffect(() => {
    filesRef.current = files;
  }, [files]);

  useEffect(() => {
    downloadUrlRef.current = downloadUrl;
  }, [downloadUrl]);

  useEffect(() => {
    return () => {
      filesRef.current.forEach((f) => {
        if (f?.url) URL.revokeObjectURL(f.url);
      });
      if (downloadUrlRef.current) URL.revokeObjectURL(downloadUrlRef.current);
    };
  }, []);

  // Extract clickable existing text spans whenever document/page changes
  useEffect(() => {
    if (step !== 2 || !pdfDocProxy || !currentPage) return undefined;
    let cancelled = false;
    setIsScanningText(true);
    setDetectedRuns([]);

    extractPageTextRuns(pdfDocProxy, currentPage, activeFileIndex)
      .then(({ runs, unscaledWidth, unscaledHeight }) => {
        if (cancelled) return;
        setDetectedRuns(runs);
        setPageMeta({ width: unscaledWidth, height: unscaledHeight });
      })
      .catch(() => {
        if (!cancelled) setDetectedRuns([]);
      })
      .finally(() => {
        if (!cancelled) setIsScanningText(false);
      });

    return () => {
      cancelled = true;
    };
  }, [step, pdfDocProxy, currentPage, activeFileIndex]);

  useEffect(() => {
    if (showSignatureModal && vTab === 'Draw' && sigCanvasRef.current) {
      const ctx = sigCanvasRef.current.getContext('2d');
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = sigColor;
    }
  }, [showSignatureModal, vTab, sigColor]);

  useEffect(() => {
    if (showDrawModal && drawCanvasRef.current) {
      const ctx = drawCanvasRef.current.getContext('2d');
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = toolColor;
    }
  }, [showDrawModal, toolColor]);

  const addPdfFiles = (fileList) => {
    setErrorMsg('');
    const validFiles = Array.from(fileList || []).filter(
      (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
    );

    if (validFiles.length === 0) {
      const msg = 'Please upload a valid PDF document (.pdf).';
      setErrorMsg(msg);
      showToast(msg, 'error');
      return;
    }

    const newFilesData = validFiles.map((f) => ({
      file: f,
      name: f.name,
      url: URL.createObjectURL(f),
    }));
    setFiles((prev) => [...prev, ...newFilesData]);
    if (step === 1) {
      setEditorMode('editText');
      setStep(2);
    }
  };

  const handleFileChange = (e) => {
    addPdfFiles(e.target.files);
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFile(false);
    addPdfFiles(e.dataTransfer.files);
  };

  const closeEditor = () => {
    files.forEach((f) => {
      if (f?.url) URL.revokeObjectURL(f.url);
    });
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    setFiles([]);
    setElements([]);
    setTextEdits([]);
    setDetectedRuns([]);
    setPdfDocProxy(null);
    setActiveTextEditId(null);
    setActiveElementId(null);
    setCurrentPage(1);
    setActiveFileIndex(0);
    setNumPages(null);
    setPageMeta({ width: 0, height: 0 });
    setPageRendered(false);
    setPreviewPages(null);
    setDownloadUrl('');
    setDownloadName('');
    setErrorMsg('');
    setStep(1);
  };

  const onDocumentLoadSuccess = (pdf) => {
    setPdfDocProxy(pdf);
    setNumPages(pdf.numPages);
    setCurrentPage(1);
  };

  const commitActiveTextEdit = useCallback(() => {
    if (!activeTextEditId) return;
    setTextEdits((prev) =>
      prev.filter((item) => {
        if (item.id !== activeTextEditId) return true;
        const textUnchanged = item.value === item.originalText;
        const styleUnchanged =
          item.color === item.origColor &&
          Math.abs(item.fontSize - item.origFontSize) < 0.1 &&
          item.isBold === item.origBold &&
          item.isItalic === item.origItalic &&
          item.fontFamily === item.origFontFamily;
        return !(textUnchanged && styleUnchanged);
      })
    );
    setActiveTextEditId(null);
  }, [activeTextEditId]);

  // Activate inline editor when clicking existing PDF text
  const handleClickTextRun = (e, run) => {
    e.stopPropagation();
    setActiveElementId(null);

    const existing = textEdits.find((item) => item.id === run.id);
    if (existing) {
      setActiveTextEditId(existing.id);
      setToolColor(existing.color);
      setBoxBgColor(existing.bgColor);
      setBoxBgEnabled(existing.useBgMask !== false);
      setTextSize(Math.round(existing.fontSize));
      setIsBold(existing.isBold);
      setIsItalic(existing.isItalic);
      setFontFamily(existing.fontFamily);
      return;
    }

    const canvasEl = pageContainerRef.current?.querySelector('.react-pdf__Page__canvas');
    const sampled = pageRendered
      ? sampleColorsFromCanvas(canvasEl, run, pageMeta.width, pageMeta.height)
      : { bgColor: '#ffffff', color: '#111827', sampled: false };

    if (!sampled.sampled) {
      showToast(
        'Background auto-match was not ready. Use the BG color picker above the text box if needed.',
        'error'
      );
    }

    const newEdit = {
      id: run.id,
      fileIndex: activeFileIndex,
      page: currentPage,
      x: run.x,
      y: run.y,
      baselineY: run.baselineY,
      width: run.width,
      height: run.height,
      originalText: run.text,
      value: run.text,
      origFontSize: run.fontSize,
      fontSize: run.fontSize,
      origFontFamily: run.fontFamily,
      fontFamily: run.fontFamily,
      origBold: run.isBold,
      isBold: run.isBold,
      origItalic: run.isItalic,
      isItalic: run.isItalic,
      origColor: sampled.color,
      color: sampled.color,
      bgColor: sampled.bgColor,
      useBgMask: sampled.sampled,
    };

    setTextEdits((prev) => [...prev, newEdit]);
    setActiveTextEditId(newEdit.id);
    setToolColor(sampled.color);
    setBoxBgColor(sampled.bgColor);
    setBoxBgEnabled(sampled.sampled);
    setTextSize(Math.round(run.fontSize));
    setIsBold(run.isBold);
    setIsItalic(run.isItalic);
    setFontFamily(run.fontFamily);
  };

  const updateTextEdit = (id, props) => {
    setTextEdits((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...props } : item))
    );
  };

  const revertTextEdit = (e, id) => {
    e.stopPropagation();
    setTextEdits((prev) => prev.filter((item) => item.id !== id));
    if (activeTextEditId === id) setActiveTextEditId(null);
  };

  const updateElement = (id, newProps) => {
    setElements((prev) =>
      prev.map((el) => (el.id === id ? { ...el, ...newProps } : el))
    );
  };

  const handlePropChange = (prop, value) => {
    if (prop === 'color') setToolColor(value);
    if (prop === 'size') setTextSize(value);
    if (prop === 'isBold') setIsBold(value);
    if (prop === 'isItalic') setIsItalic(value);
    if (prop === 'fontFamily') setFontFamily(value);
    if (prop === 'bgColor') setBoxBgColor(value);
    if (prop === 'useBgMask') setBoxBgEnabled(value);
    if (prop === 'highlightColor') setHighlightColor(value);

    // Sync active existing-text edit if selected
    if (activeTextEditId) {
      if (prop === 'size') {
        updateTextEdit(activeTextEditId, { fontSize: value });
      } else if (prop === 'bgColor') {
        setBoxBgEnabled(true);
        updateTextEdit(activeTextEditId, { bgColor: value, useBgMask: true });
      } else if (
        ['color', 'useBgMask', 'isBold', 'isItalic', 'fontFamily'].includes(prop)
      ) {
        updateTextEdit(activeTextEditId, { [prop]: value });
      }
      return;
    }

    // Sync active overlay element if selected
    if (activeElementId) {
      if (prop === 'highlightColor') {
        const active = elements.find((el) => el.id === activeElementId);
        if (active?.type === 'highlight') {
          updateElement(activeElementId, { color: value });
        }
      } else if (prop === 'bgColor') {
        setBoxBgEnabled(true);
        updateElement(activeElementId, { bgColor: value, useBgMask: true });
      } else {
        updateElement(activeElementId, { [prop]: value });
      }
    }
  };

  const handleSelectElement = (e, el) => {
    e.stopPropagation();
    commitActiveTextEdit();
    setActiveElementId(el.id);
    if (el.type === 'highlight' && el.color) setHighlightColor(el.color);
    else if (el.color) setToolColor(el.color);
    if (el.size) setTextSize(el.size);
    if (el.isBold !== undefined) setIsBold(el.isBold);
    if (el.isItalic !== undefined) setIsItalic(el.isItalic);
    if (el.fontFamily) setFontFamily(el.fontFamily);
    if (el.bgColor) setBoxBgColor(el.bgColor);
    if (el.useBgMask !== undefined) setBoxBgEnabled(el.useBgMask);
  };

  const addElement = (type) => {
    commitActiveTextEdit();
    setEditorMode('annotate');

    let value = '';
    let fontStyle = CSS_FONT_MAP[fontFamily];
    let isImage = false;
    let imgData = null;
    let finalColor = toolColor;

    if (type === 'signature') {
      if (vTab === 'Draw' && drawnSignature) {
        isImage = true;
        imgData = drawnSignature;
      } else if (vTab === 'Upload' && uploadedSig) {
        isImage = true;
        imgData = uploadedSig;
      } else if (fullName.trim()) {
        value = fullName.trim();
        fontStyle = SIGNATURE_FONTS[selectedStyle] || SIGNATURE_FONTS[0];
        finalColor = sigColor;
      } else {
        setHTab('Signature');
        setShowSignatureModal(true);
        return;
      }
    } else if (type === 'stamp') {
      if (uploadedStamp) {
        isImage = true;
        imgData = uploadedStamp;
      } else {
        setHTab('Stamp');
        setVTab('Upload');
        setShowSignatureModal(true);
        return;
      }
    } else if (type === 'text') {
      value = 'Type text here...';
    } else if (type === 'replaceText') {
      value = 'New text';
    }

    const baseW = isImage
      ? 180
      : type === 'signature'
      ? 200
      : type === 'text' || type === 'replaceText'
      ? 180
      : 150;
    const baseH = isImage
      ? 90
      : type === 'signature'
      ? 60
      : type === 'text'
      ? 40
      : type === 'replaceText'
      ? 30
      : 80;

    const newElement = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      type,
      fileIndex: activeFileIndex,
      page: currentPage,
      x: 40,
      y: 60,
      width: baseW,
      height: baseH,
      value,
      fontStyle,
      fontFamily,
      isImage,
      imgData,
      color:
        type === 'highlight'
          ? highlightColor
          : type === 'redact'
          ? '#000000'
          : finalColor,
      size: textSize,
      isBold,
      isItalic,
      bgColor: boxBgColor,
      useBgMask: type === 'replaceText' ? boxBgEnabled : false,
    };

    setElements((prev) => [...prev, newElement]);
    setActiveElementId(newElement.id);
    setMobileView('pdf');
  };

  const applyModalSettings = () => {
    if (
      hTab === 'Signature' &&
      vTab === 'Draw' &&
      sigCanvasRef.current &&
      hasDrawnInModal
    ) {
      setDrawnSignature(sigCanvasRef.current.toDataURL('image/png'));
    }
    setShowSignatureModal(false);
  };

  const handleImageUpload = (e, targetType) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (PNG, JPG, or WebP).', 'error');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result;
      if (!dataUrl) return;
      if (targetType === 'sig') {
        setUploadedSig(dataUrl);
      } else if (targetType === 'stamp') {
        setUploadedStamp(dataUrl);
      } else {
        setEditorMode('annotate');
        const newElement = {
          id: Date.now() + Math.floor(Math.random() * 1000),
          type: 'image',
          fileIndex: activeFileIndex,
          page: currentPage,
          x: 40,
          y: 60,
          width: 150,
          height: 150,
          isImage: true,
          imgData: dataUrl,
        };
        setElements((prev) => [...prev, newElement]);
        setActiveElementId(newElement.id);
        setMobileView('pdf');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const startDrawing = (e, canvasEl, mode) => {
    if (!canvasEl) return;
    const { x, y } = getCanvasPoint(e, canvasEl);
    const ctx = canvasEl.getContext('2d');
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = mode === 'freehand' ? toolColor : sigColor;
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
    if (mode === 'freehand') setHasDrawnFreehand(true);
    else setHasDrawnInModal(true);
  };

  const draw = (e, canvasEl, mode) => {
    if (!isDrawing || !canvasEl) return;
    const { x, y } = getCanvasPoint(e, canvasEl);
    const ctx = canvasEl.getContext('2d');
    ctx.strokeStyle = mode === 'freehand' ? toolColor : sigColor;
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => setIsDrawing(false);

  const clearCanvas = (canvasEl, mode) => {
    if (!canvasEl) return;
    const ctx = canvasEl.getContext('2d');
    ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
    if (mode === 'freehand') setHasDrawnFreehand(false);
    else {
      setHasDrawnInModal(false);
      setDrawnSignature(null);
    }
  };

  const saveFreehandDraw = () => {
    if (!drawCanvasRef.current || !hasDrawnFreehand) {
      showToast('Please draw something first.', 'error');
      return;
    }
    setEditorMode('annotate');
    const dataUrl = drawCanvasRef.current.toDataURL('image/png');
    const newElement = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      type: 'draw',
      fileIndex: activeFileIndex,
      page: currentPage,
      x: 40,
      y: 60,
      width: 200,
      height: 100,
      isImage: true,
      imgData: dataUrl,
    };
    setElements((prev) => [...prev, newElement]);
    setActiveElementId(newElement.id);
    setHasDrawnFreehand(false);
    setShowDrawModal(false);
    setMobileView('pdf');
  };

  const deleteElement = (e, id) => {
    e.stopPropagation();
    setElements((prev) => prev.filter((el) => el.id !== id));
    if (activeElementId === id) setActiveElementId(null);
  };

  const saveAndDownload = async () => {
    if (!activeFile) return;
    commitActiveTextEdit();
    setIsProcessing(true);
    setErrorMsg('');
    setActiveElementId(null);

    try {
      const arrayBuffer = await activeFile.file.arrayBuffer();
      let pdfDoc;
      try {
        pdfDoc = await PDFDocument.load(arrayBuffer);
      } catch {
        throw new Error(
          'This PDF appears to be encrypted or damaged. Unlock it first using Unlock PDF before editing.'
        );
      }

      if (pdfDoc.isEncrypted) {
        throw new Error(
          'Password-protected PDFs cannot be edited directly in the browser. Unlock it first with Unlock PDF.'
        );
      }

      const fontCache = {};
      let hadUnsupportedChars = false;

      // 1. Apply inline existing-text edits first (underneath overlay annotations)
      const activeTextEdits = textEdits.filter((item) => {
        if (item.fileIndex !== activeFileIndex) return false;
        const textUnchanged = item.value === item.originalText;
        const styleUnchanged =
          item.color === item.origColor &&
          Math.abs(item.fontSize - item.origFontSize) < 0.1 &&
          item.isBold === item.origBold &&
          item.isItalic === item.origItalic &&
          item.fontFamily === item.origFontFamily;
        return !(textUnchanged && styleUnchanged);
      });

      for (const edit of activeTextEdits) {
        if (edit.page < 1 || edit.page > pdfDoc.getPageCount()) continue;
        const page = pdfDoc.getPages()[edit.page - 1];
        const box = page.getCropBox ? page.getCropBox() : { x: 0, y: 0, ...page.getSize() };

        // Tight background patch only when BG mask is enabled
        if (edit.useBgMask !== false) {
          const coverX = box.x + edit.x - 0.5;
          const coverW = edit.width + 1;
          const coverH = edit.height + 0.5;
          const coverY = box.y + box.height - (edit.y - 0.25) - coverH;

          page.drawRectangle({
            x: coverX,
            y: coverY,
            width: coverW,
            height: coverH,
            color: hexToRgb(edit.bgColor || '#FFFFFF'),
            opacity: 1,
          });
        }

        // Empty text means user deleted the text run visually
        if (edit.value) {
          const font = await getStandardFont(
            pdfDoc,
            fontCache,
            edit.fontFamily || 'helvetica',
            edit.isBold,
            edit.isItalic
          );
          const fontSize = Math.max(4, Number(edit.fontSize) || 12);
          const { safe, replaced } = sanitizeWinAnsiText(edit.value);
          if (replaced) hadUnsupportedChars = true;

          const sameSize = Math.abs(fontSize - edit.origFontSize) < 0.25;
          const drawBaselineY = sameSize
            ? box.y + box.height - edit.baselineY
            : box.y + box.height - (edit.y + fontSize * 0.9);

          page.drawText(safe, {
            x: box.x + edit.x,
            y: drawBaselineY,
            size: fontSize,
            font,
            color: hexToRgb(edit.color || '#000000'),
          });
        }
      }

      // 2. Apply overlay annotations, images, shapes & signatures
      const currentFileElements = elements.filter(
        (el) => el.fileIndex === activeFileIndex
      );

      for (const el of currentFileElements) {
        if (el.page < 1 || el.page > pdfDoc.getPageCount()) continue;
        const page = pdfDoc.getPages()[el.page - 1];
        const box = page.getCropBox ? page.getCropBox() : { x: 0, y: 0, ...page.getSize() };

        const actualX = box.x + el.x;
        const actualW = el.width;
        const actualH = el.height;
        const actualY = box.y + box.height - el.y - actualH;

        if (el.type === 'text' || el.type === 'replaceText') {
          if (el.type === 'replaceText' && el.useBgMask !== false) {
            page.drawRectangle({
              x: actualX,
              y: actualY,
              width: actualW,
              height: actualH,
              color: hexToRgb(el.bgColor || '#FFFFFF'),
              opacity: 1,
            });
          }

          const font = await getStandardFont(
            pdfDoc,
            fontCache,
            el.fontFamily || 'helvetica',
            el.isBold,
            el.isItalic
          );
          const fontSize = Math.max(6, Number(el.size) || 12);
          const lineHeight = fontSize * 1.2;
          const { safe, replaced } = sanitizeWinAnsiText(el.value);
          if (replaced) hadUnsupportedChars = true;

          const lines = wrapTextLines(safe, actualW - 8, font, fontSize);
          let cursorY = box.y + box.height - el.y - fontSize - 2;
          const textColor = hexToRgb(el.color);

          for (const line of lines) {
            if (cursorY < actualY - fontSize * 0.25) break;
            if (line) {
              page.drawText(line, {
                x: actualX + 4,
                y: cursorY,
                size: fontSize,
                font,
                color: textColor,
              });
            }
            cursorY -= lineHeight;
          }
        } else if (el.type === 'signature') {
          const dataUrl =
            el.isImage && el.imgData
              ? el.imgData
              : textToImageDataUrl(
                  el.value,
                  el.fontStyle,
                  actualW,
                  actualH,
                  el.color
                );
          const pdfImage = await embedImageDataUrl(pdfDoc, dataUrl);
          page.drawImage(pdfImage, {
            x: actualX,
            y: actualY,
            width: actualW,
            height: actualH,
          });
        } else if (el.type === 'image' || el.type === 'draw' || el.type === 'stamp') {
          const pdfImage = await embedImageDataUrl(pdfDoc, el.imgData);
          page.drawImage(pdfImage, {
            x: actualX,
            y: actualY,
            width: actualW,
            height: actualH,
          });
        } else if (el.type === 'highlight') {
          page.drawRectangle({
            x: actualX,
            y: actualY,
            width: actualW,
            height: actualH,
            color: hexToRgb(el.color),
            opacity: 0.45,
          });
        } else if (el.type === 'redact') {
          page.drawRectangle({
            x: actualX,
            y: actualY,
            width: actualW,
            height: actualH,
            color: rgb(0, 0, 0),
            opacity: 1,
          });
        } else if (el.type === 'rect') {
          page.drawRectangle({
            x: actualX,
            y: actualY,
            width: actualW,
            height: actualH,
            borderColor: hexToRgb(el.color),
            borderWidth: 2,
          });
        } else if (el.type === 'circle') {
          page.drawEllipse({
            x: actualX + actualW / 2,
            y: actualY + actualH / 2,
            xScale: actualW / 2,
            yScale: actualH / 2,
            borderColor: hexToRgb(el.color),
            borderWidth: 2,
          });
        }
      }

      pdfDoc.setCreator('MasterPdf Online Editor');
      pdfDoc.setModificationDate(new Date());

      const finalPdfBytes = await pdfDoc.save();
      const blob = new Blob([finalPdfBytes], { type: 'application/pdf' });
      const outUrl = URL.createObjectURL(blob);
      const outName = `Edited_${sanitizeFileName(activeFile.name)}`;

      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
      setDownloadUrl(outUrl);
      setDownloadName(outName);
      setPreviewPages(null);

      if (hadUnsupportedChars) {
        showToast(
          'Some special/non-Latin characters were replaced with "?" in standard PDF fonts.',
          'error'
        );
      } else {
        showToast('Edited PDF ready — preview it below or download.', 'success');
      }

      // Render in-page preview first (no forced auto-download popup)
      setStep(4);
    } catch (error) {
      const msg =
        error?.message ||
        'Failed to edit document. Please check that the PDF is not locked or corrupted.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const currentPageTextEdits = textEdits.filter(
    (item) => item.page === currentPage && item.fileIndex === activeFileIndex
  );
  const editedRunIds = new Set(currentPageTextEdits.map((e) => e.id));
  const totalEditsCount =
    textEdits.filter((e) => e.fileIndex === activeFileIndex).length +
    elements.filter((e) => e.fileIndex === activeFileIndex).length;

  return (
    <div
      className={`min-h-screen flex flex-col font-sans bg-[#F5F5F7] text-gray-900 ${
        step === 2 ? 'overflow-hidden h-screen' : ''
      }`}
    >
      <Head>
        <title>Edit PDF Online Free — Click to Edit Existing Text | MasterPdf</title>
        <meta
          name="description"
          content="Edit existing PDF text right inside your browser with MasterPdf. Click any text line to modify or delete it, add images, highlights, shapes, and signatures."
        />
        <meta name="robots" content="index, follow" />
        <meta
          property="og:title"
          content="Edit PDF Online Free — Click to Edit Existing Text | MasterPdf"
        />
        <meta
          property="og:description"
          content="Click existing text in a PDF to edit in place with automatic background color matching—plus images, drawings, highlights, and signatures."
        />
        <meta property="og:url" content={PAGE_URL} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="MasterPdf" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Edit PDF Online Free | MasterPdf" />
        <meta
          name="twitter:description"
          content="Click-to-edit PDF text editor running locally in your browser with zero server uploads."
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD_SCHEMA) }}
        />
      </Head>

      <Navbar />

      <main
        className={`flex-grow flex flex-col pt-[72px] w-full relative ${
          step === 2 ? 'h-[calc(100vh-72px)] overflow-hidden' : ''
        }`}
      >
        {/* STEP 1: LANDING & UPLOADER */}
        {step === 1 && (
          <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-12">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                if (!isDraggingFile) setIsDraggingFile(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setIsDraggingFile(false);
              }}
              onDrop={handleDrop}
              className={`w-full max-w-4xl mx-auto bg-white rounded-2xl shadow-sm border-2 p-8 sm:p-14 text-center mb-16 transition ${
                isDraggingFile ? 'border-[#E5322D] bg-red-50/40' : 'border-gray-200'
              }`}
            >
              <div className="inline-flex items-center gap-2 bg-red-100 text-[#E5322D] px-3.5 py-1 rounded-full text-xs font-bold mb-4">
                <Edit3 size={14} /> Click-to-Edit Existing PDF Text
              </div>
              <h1 className="text-3xl sm:text-5xl font-bold text-gray-900 mb-4 tracking-tight">
                Edit PDF Document Online
              </h1>
              <p className="text-base sm:text-lg text-gray-600 mb-8 max-w-2xl mx-auto leading-relaxed">
                Click directly on existing text inside your PDF to edit or replace it with auto
                background matching—or add new text, images, highlights, shapes, drawings, and
                signatures right in your browser.
              </p>

              <input
                type="file"
                id="pdf-edit-upload"
                accept=".pdf,application/pdf"
                multiple
                onChange={handleFileChange}
                className="hidden"
              />
              <label
                htmlFor="pdf-edit-upload"
                className="cursor-pointer bg-[#E5322D] hover:bg-red-700 text-white text-lg font-bold py-4 px-10 rounded-xl shadow-lg transition-colors inline-flex items-center justify-center gap-3 w-full sm:w-auto"
              >
                <UploadCloud size={24} /> Select PDF file
              </label>
              <p className="mt-4 text-sm text-gray-500">
                or drag and drop PDF file(s) here • Runs locally inside your browser
              </p>

              {errorMsg && (
                <div className="mt-6 max-w-xl mx-auto flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-xl text-left">
                  <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </div>

            {/* How-To */}
            <section className="mb-14">
              <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
                How to Edit Existing Text in a PDF
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                  <span className="inline-flex w-8 h-8 rounded-full bg-red-100 text-[#E5322D] font-bold text-sm items-center justify-center mb-3">
                    1
                  </span>
                  <h3 className="font-bold text-gray-900 mb-2">Open Your PDF</h3>
                  <p className="text-sm text-gray-600">
                    Upload an unlocked PDF. MasterPdf scans the page text layer locally inside your
                    browser using PDF.js.
                  </p>
                </div>
                <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                  <span className="inline-flex w-8 h-8 rounded-full bg-red-100 text-[#E5322D] font-bold text-sm items-center justify-center mb-3">
                    2
                  </span>
                  <h3 className="font-bold text-gray-900 mb-2">Click Any Line to Edit</h3>
                  <p className="text-sm text-gray-600">
                    Click directly on words or lines to type changes or clear text. Colors, size,
                    bold, and italic styles are detected automatically and stay editable.
                  </p>
                </div>
                <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                  <span className="inline-flex w-8 h-8 rounded-full bg-red-100 text-[#E5322D] font-bold text-sm items-center justify-center mb-3">
                    3
                  </span>
                  <h3 className="font-bold text-gray-900 mb-2">Preview & Export Cleanly</h3>
                  <p className="text-sm text-gray-600">
                    Click Export to mask replaced lines with their sampled background color, inspect
                    the live preview, and download your updated PDF.
                  </p>
                </div>
              </div>
            </section>

            {/* Honest Technical Note */}
            <section className="max-w-4xl mx-auto bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 shadow-sm mb-14 flex items-start gap-4">
              <Info size={26} className="text-blue-600 shrink-0 mt-1" />
              <div>
                <h2 className="text-lg font-bold text-gray-900 mb-1.5">
                  Editing Mode & Limitation Note
                </h2>
                <p className="text-sm text-gray-600 leading-relaxed">
                  Click-to-edit masks the original text region with the sampled background color
                  and writes replacement text locally via <strong>pdf-lib</strong>. Original font
                  families fall back to standard Helvetica, Times, or Courier. For full paragraph
                  reflow across pages, convert with{' '}
                  <Link href="/pdf-to-word" className="text-[#E5322D] font-semibold hover:underline">
                    PDF to Word
                  </Link>
                  , edit in Word or Google Docs, and convert back with{' '}
                  <Link href="/word-to-pdf" className="text-[#E5322D] font-semibold hover:underline">
                    Word to PDF
                  </Link>
                  .
                </p>
              </div>
            </section>

            {/* FAQs */}
            <section className="max-w-4xl mx-auto mb-14">
              <h2 className="text-2xl font-bold text-gray-900 mb-5 text-center">
                Frequently Asked Questions
              </h2>
              <div className="space-y-3">
                {FAQS.map((item, idx) => (
                  <details
                    key={idx}
                    className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm"
                  >
                    <summary className="font-bold text-gray-900 cursor-pointer list-none flex items-center justify-between gap-3">
                      <span>{item.q}</span>
                      <ChevronDown size={18} className="text-gray-500 shrink-0" />
                    </summary>
                    <p className="text-sm text-gray-600 mt-3 leading-relaxed">{item.a}</p>
                  </details>
                ))}
              </div>
            </section>

            {/* Related Tools */}
            <section>
              <h2 className="text-xl font-bold text-gray-900 mb-4 text-center">
                Related PDF Tools
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {RELATED_TOOLS.map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <Link
                      key={tool.href}
                      href={tool.href}
                      className="bg-white border border-gray-200 hover:border-[#E5322D] rounded-xl p-4 shadow-sm transition block"
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <Icon size={17} className={`${tool.color} shrink-0`} />
                        <h3 className="font-bold text-gray-900 text-sm">{tool.name}</h3>
                      </div>
                      <p className="text-xs text-gray-500">{tool.desc}</p>
                    </Link>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* STEP 2: ACTIVE EDITOR WORKSPACE */}
        {step === 2 && activeFile && (
          <div className="w-full h-full flex flex-col bg-white shadow-lg overflow-hidden">
            {/* Top Toolbar */}
            <div className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-2 sm:px-4 shrink-0 w-full z-20 shadow-sm overflow-x-auto">
              <div className="flex items-center gap-1 sm:gap-1.5 min-w-max">
                <button
                  type="button"
                  onClick={() => {
                    setActiveElementId(null);
                    setEditorMode('editText');
                  }}
                  className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                    editorMode === 'editText'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-gray-700 hover:bg-gray-100 dark:hover:bg-slate-700'
                  }`}
                  title="Click existing PDF text to edit"
                >
                  <Edit3 size={16} />
                  <span>Edit Text</span>
                </button>

                <div className="w-px h-6 bg-gray-300 mx-1" />

                <button
                  type="button"
                  onClick={() => addElement('text')}
                  className="flex items-center gap-1 hover:bg-gray-100 dark:hover:bg-slate-700 p-2 rounded-lg text-gray-700 transition cursor-pointer"
                  title="Add New Text Box"
                >
                  <Type size={18} className="text-[#E5322D]" />
                  <span className="text-xs font-bold hidden sm:block">Add Text</span>
                </button>
                <button
                  type="button"
                  onClick={() => addElement('replaceText')}
                  className="flex items-center gap-1 hover:bg-gray-100 dark:hover:bg-slate-700 p-2 rounded-lg text-gray-700 transition cursor-pointer"
                  title="Manual Cover & Replace Box (good for scanned PDFs)"
                >
                  <Square size={16} className="text-blue-500" />
                  <span className="text-xs font-bold hidden xl:block">Cover Box</span>
                </button>

                <div className="w-px h-6 bg-gray-300 mx-1" />

                <input
                  type="file"
                  id="img-upload-tool"
                  accept="image/*"
                  onChange={(e) => handleImageUpload(e, 'general')}
                  className="hidden"
                />
                <label
                  htmlFor="img-upload-tool"
                  className="flex items-center gap-1 hover:bg-gray-100 dark:hover:bg-slate-700 p-2 rounded-lg text-gray-700 transition cursor-pointer"
                  title="Add Image"
                >
                  <ImageIcon size={18} className="text-[#E5322D]" />
                  <span className="text-xs font-bold hidden sm:block">Image</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    commitActiveTextEdit();
                    setHasDrawnFreehand(false);
                    setShowDrawModal(true);
                  }}
                  className="flex items-center gap-1 hover:bg-gray-100 dark:hover:bg-slate-700 p-2 rounded-lg text-gray-700 transition cursor-pointer"
                  title="Freehand Draw"
                >
                  <PenTool size={18} className="text-[#E5322D]" />
                  <span className="text-xs font-bold hidden sm:block">Draw</span>
                </button>

                <div className="w-px h-6 bg-gray-300 mx-1" />

                <button
                  type="button"
                  onClick={() => addElement('highlight')}
                  className="flex items-center gap-1 hover:bg-gray-100 dark:hover:bg-slate-700 p-2 rounded-lg text-gray-700 transition cursor-pointer"
                  title="Highlight Box"
                >
                  <Highlighter size={18} style={{ color: highlightColor }} />
                  <span className="text-xs font-bold hidden xl:block">Highlight</span>
                </button>
                <button
                  type="button"
                  onClick={() => addElement('redact')}
                  className="flex items-center gap-1 hover:bg-gray-100 dark:hover:bg-slate-700 p-2 rounded-lg text-gray-700 transition cursor-pointer"
                  title="Visual Blackout Box"
                >
                  <Square size={17} className="text-black fill-black" />
                  <span className="text-xs font-bold hidden xl:block">Blackout</span>
                </button>
                <button
                  type="button"
                  onClick={() => addElement('rect')}
                  className="flex items-center gap-1 hover:bg-gray-100 dark:hover:bg-slate-700 p-2 rounded-lg text-gray-700 transition cursor-pointer"
                  title="Rectangle"
                >
                  <Square size={17} className="text-[#E5322D]" />
                </button>
                <button
                  type="button"
                  onClick={() => addElement('circle')}
                  className="flex items-center gap-1 hover:bg-gray-100 dark:hover:bg-slate-700 p-2 rounded-lg text-gray-700 transition cursor-pointer"
                  title="Circle"
                >
                  <Circle size={17} className="text-[#E5322D]" />
                </button>
              </div>

              <div className="flex items-center gap-2 sm:gap-3 shrink-0 ml-2 sm:ml-4">
                <div className="hidden sm:flex items-center gap-1 bg-gray-100 rounded p-1">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.2).toFixed(2))))}
                    aria-label="Zoom out"
                    className="p-1 hover:bg-white rounded text-gray-600 cursor-pointer"
                  >
                    <ZoomOut size={14} />
                  </button>
                  <span className="text-[11px] font-bold text-gray-700 w-9 text-center">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.2).toFixed(2))))}
                    aria-label="Zoom in"
                    className="p-1 hover:bg-white rounded text-gray-600 cursor-pointer"
                  >
                    <ZoomIn size={14} />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={saveAndDownload}
                  disabled={isProcessing}
                  className="bg-[#E5322D] hover:bg-red-700 text-white font-bold py-1.5 px-3 sm:px-4 rounded-lg shadow transition disabled:opacity-50 flex items-center gap-2 text-xs sm:text-sm cursor-pointer"
                >
                  {isProcessing ? (
                    <Loader2 className="animate-spin" size={14} />
                  ) : (
                    <Save size={14} />
                  )}
                  <span className="hidden sm:block">
                    Export{totalEditsCount > 0 ? ` (${totalEditsCount})` : ''}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={closeEditor}
                  aria-label="Close editor"
                  title="Close editor"
                  className="text-gray-400 hover:text-red-500 p-1 cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Helpful Context Banner */}
            {editorMode === 'editText' && (
              <div className="bg-blue-50 border-b border-blue-200 text-blue-900 text-xs px-4 py-1.5 flex items-center justify-between gap-2 shrink-0">
                {isScanningText ? (
                  <span className="flex items-center gap-2">
                    <Loader2 size={13} className="animate-spin" /> Detecting editable text on page {currentPage}...
                  </span>
                ) : detectedRuns.length > 0 ? (
                  <span>
                    <strong>Edit Text Mode:</strong> Click directly on any line ({detectedRuns.length} detected) to edit or clear it.
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5">
                    <AlertTriangle size={13} className="text-amber-600 shrink-0" />
                    No selectable text found on this page (likely a scanned image PDF). Try{' '}
                    <Link href="/ocr-pdf" className="underline font-bold">
                      OCR PDF
                    </Link>{' '}
                    or use Cover Box / Add Text.
                  </span>
                )}
              </div>
            )}

            {errorMsg && (
              <div className="bg-red-50 border-b border-red-200 text-red-700 text-xs sm:text-sm px-4 py-2 flex items-center justify-between gap-2 shrink-0">
                <span className="flex items-center gap-2">
                  <AlertTriangle size={15} className="shrink-0" /> {errorMsg}
                </span>
                <button
                  type="button"
                  onClick={() => setErrorMsg('')}
                  className="text-red-500 hover:text-red-800 cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>
            )}

            <div className="flex-grow flex flex-row overflow-hidden relative bg-[#E4E4E4] dark:bg-slate-900">
              {/* Left Thumbnail Rail */}
              <div
                className={`w-32 sm:w-40 lg:w-44 bg-gray-100 border-r border-gray-300 p-4 flex-col items-center gap-4 overflow-y-auto shrink-0 z-10 ${
                  mobileView === 'pages' ? 'flex absolute inset-0 w-full z-40' : 'hidden lg:flex'
                }`}
              >
                {mobileView === 'pages' && (
                  <div className="w-full flex justify-between items-center mb-2 lg:hidden">
                    <h2 className="font-bold text-gray-800 text-base">Pages</h2>
                    <button
                      type="button"
                      onClick={() => setMobileView('pdf')}
                      aria-label="Close pages panel"
                      className="p-2 text-gray-500 cursor-pointer"
                    >
                      <X size={20} />
                    </button>
                  </div>
                )}

                {workerReady && numPages ? (
                  <Document file={activeFile.url}>
                    {Array.from({ length: numPages }, (_, i) => (
                      <div
                        key={i}
                        onClick={() => {
                          commitActiveTextEdit();
                          setCurrentPage(i + 1);
                          if (mobileView === 'pages') setMobileView('pdf');
                        }}
                        className="flex flex-col items-center mb-4 cursor-pointer group"
                      >
                        <div
                          className={`border-2 p-1 shadow-sm transition-all ${
                            currentPage === i + 1
                              ? 'border-[#E5322D] scale-105 shadow-md'
                              : 'border-transparent group-hover:border-gray-300'
                          }`}
                          style={{ backgroundColor: '#ffffff' }}
                        >
                          <Page
                            pageNumber={i + 1}
                            width={84}
                            renderTextLayer={false}
                            renderAnnotationLayer={false}
                          />
                        </div>
                        <span
                          className={`text-xs font-bold mt-2 ${
                            currentPage === i + 1 ? 'text-[#E5322D]' : 'text-gray-500'
                          }`}
                        >
                          {i + 1}
                        </span>
                      </div>
                    ))}
                  </Document>
                ) : (
                  <p className="text-xs text-gray-500">Loading pages...</p>
                )}
              </div>

              {/* Center PDF Canvas */}
              <div
                className={`flex-grow flex-col relative min-w-0 ${
                  mobileView === 'pdf' ? 'flex' : 'hidden lg:flex'
                }`}
              >
                {/* Page Navigation Pill */}
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-gray-900/85 backdrop-blur-sm text-white px-4 py-2 rounded-full flex items-center gap-4 z-30 shadow-lg">
                  <button
                    type="button"
                    onClick={() => {
                      commitActiveTextEdit();
                      setCurrentPage((p) => Math.max(1, p - 1));
                    }}
                    aria-label="Previous page"
                    className="hover:text-[#E5322D] cursor-pointer"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <span className="text-xs font-bold min-w-[64px] text-center">
                    Pg {currentPage}/{numPages || '-'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      commitActiveTextEdit();
                      setCurrentPage((p) => Math.min(numPages || 1, p + 1));
                    }}
                    aria-label="Next page"
                    className="hover:text-[#E5322D] cursor-pointer"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>

                <div
                  className="flex-grow overflow-auto p-3 sm:p-6 lg:p-8 text-center pb-24 lg:pb-16"
                  onMouseDown={() => {
                    commitActiveTextEdit();
                    setActiveElementId(null);
                  }}
                >
                  <div
                    ref={pageContainerRef}
                    className="relative shadow-2xl select-none overflow-visible inline-block text-left"
                    style={{ backgroundColor: '#ffffff' }}
                    onMouseDown={(e) => e.stopPropagation()}
                  >
                    {workerReady && (
                      <Document
                        file={activeFile.url}
                        onLoadSuccess={onDocumentLoadSuccess}
                        loading={
                          <div className="p-10 text-gray-500 font-medium text-sm">
                            Loading Document...
                          </div>
                        }
                        error={
                          <div className="p-10 text-red-600 font-medium text-sm max-w-sm">
                            Could not render this PDF. It may be password-protected or corrupted.
                          </div>
                        }
                      >
                        <Page
                          pageNumber={currentPage}
                          scale={zoom}
                          renderTextLayer={false}
                          renderAnnotationLayer={false}
                          onRenderSuccess={() => setPageRendered(true)}
                        />
                      </Document>
                    )}

                    {/* LAYER 1: Clickable Existing PDF Text Runs (editText mode) */}
                    {editorMode === 'editText' &&
                      detectedRuns.map((run) => {
                        if (editedRunIds.has(run.id)) return null;
                        return (
                          <button
                            key={run.id}
                            type="button"
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => handleClickTextRun(e, run)}
                            title="Click to edit text"
                            className="absolute z-10 border border-dashed border-blue-400/40 hover:border-blue-600 hover:bg-blue-500/10 rounded-[2px] cursor-text transition-colors p-0 bg-transparent"
                            style={{
                              left: `${run.x * zoom - 1}px`,
                              top: `${run.y * zoom - 1}px`,
                              width: `${Math.max(12, run.width * zoom + 2)}px`,
                              height: `${Math.max(12, run.height * zoom + 2)}px`,
                            }}
                          />
                        );
                      })}

                    {/* LAYER 2: Active & Committed Existing-Text Replacements */}
                    {currentPageTextEdits.map((edit) => {
                      const isActive = activeTextEditId === edit.id;
                      const sameSize = Math.abs(edit.fontSize - edit.origFontSize) < 0.25;
                      const topPos = sameSize
                        ? (edit.baselineY - edit.fontSize * 0.9) * zoom
                        : edit.y * zoom;
                      const showMask = edit.useBgMask !== false;
                      const barBelow = edit.y * zoom < 36;

                      return (
                        <React.Fragment key={edit.id}>
                          {/* Tight opaque background mask over original PDF glyphs */}
                          {showMask && (
                            <div
                              className="absolute z-[15] pointer-events-none"
                              style={{
                                left: `${(edit.x - 0.5) * zoom}px`,
                                top: `${(edit.y - 0.25) * zoom}px`,
                                width: `${(edit.width + 1) * zoom}px`,
                                height: `${(edit.height + 0.5) * zoom}px`,
                                backgroundColor: edit.bgColor || '#ffffff',
                              }}
                            />
                          )}

                          {isActive ? (
                            <div
                              onMouseDown={(e) => e.stopPropagation()}
                              onTouchStart={(e) => e.stopPropagation()}
                              className="absolute z-30"
                              style={{
                                left: `${(edit.x - 2) * zoom}px`,
                                top: `${(edit.y - 2) * zoom}px`,
                              }}
                            >
                              {/* Mobile-friendly floating BG Patch quick toolbar */}
                              <div
                                onMouseDown={(e) => e.stopPropagation()}
                                onTouchStart={(e) => e.stopPropagation()}
                                className="absolute left-0 flex items-center gap-1.5 bg-white border border-gray-300 rounded-md px-1.5 py-1 shadow-md w-max z-40"
                                style={
                                  barBelow
                                    ? { top: 'calc(100% + 5px)' }
                                    : { bottom: 'calc(100% + 5px)' }
                                }
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = edit.useBgMask === false;
                                    setBoxBgEnabled(next);
                                    updateTextEdit(edit.id, { useBgMask: next });
                                  }}
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded cursor-pointer ${
                                    showMask
                                      ? 'bg-blue-600 text-white'
                                      : 'bg-gray-200 text-gray-800'
                                  }`}
                                  title="Toggle background cover patch"
                                >
                                  {showMask ? 'BG On' : 'No Patch'}
                                </button>
                                <input
                                  type="color"
                                  value={edit.bgColor || '#ffffff'}
                                  onChange={(e) => {
                                    setBoxBgColor(e.target.value);
                                    setBoxBgEnabled(true);
                                    updateTextEdit(edit.id, {
                                      bgColor: e.target.value,
                                      useBgMask: true,
                                    });
                                  }}
                                  className="w-5 h-5 p-0 border border-gray-300 rounded cursor-pointer bg-white"
                                  title="Match background color"
                                  aria-label="Match background color"
                                />
                                <button
                                  type="button"
                                  onClick={(e) => revertTextEdit(e, edit.id)}
                                  title="Revert to original text"
                                  aria-label="Revert to original text"
                                  className="p-0.5 text-gray-600 hover:text-[#E5322D] cursor-pointer"
                                >
                                  <RotateCcw size={13} />
                                </button>
                                <button
                                  type="button"
                                  onClick={commitActiveTextEdit}
                                  title="Done editing line"
                                  aria-label="Done editing line"
                                  className="p-0.5 text-green-600 hover:text-green-800 cursor-pointer"
                                >
                                  <Check size={14} />
                                </button>
                              </div>

                              <input
                                type="text"
                                autoFocus
                                value={edit.value}
                                onChange={(e) =>
                                  updateTextEdit(edit.id, { value: e.target.value })
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === 'Escape') {
                                    e.preventDefault();
                                    commitActiveTextEdit();
                                  }
                                }}
                                style={{
                                  width: `${Math.max(
                                    (edit.width + 18) * zoom,
                                    (edit.value.length + 2) * edit.fontSize * zoom * 0.58
                                  )}px`,
                                  minHeight: `${(edit.height + 3) * zoom}px`,
                                  fontSize: `${edit.fontSize * zoom}px`,
                                  fontFamily: CSS_FONT_MAP[edit.fontFamily] || CSS_FONT_MAP.helvetica,
                                  fontWeight: edit.isBold ? 'bold' : 'normal',
                                  fontStyle: edit.isItalic ? 'italic' : 'normal',
                                  color: edit.color,
                                  backgroundColor: showMask
                                    ? edit.bgColor || '#ffffff'
                                    : 'rgba(255,255,255,0.78)',
                                  lineHeight: 1.15,
                                }}
                                className="px-0.5 border border-blue-600 ring-2 ring-blue-300/60 outline-none rounded-[2px] shadow-sm"
                              />
                            </div>
                          ) : (
                            <div
                              onMouseDown={(e) => e.stopPropagation()}
                              onClick={(e) => handleClickTextRun(e, edit)}
                              title="Click to re-edit text"
                              className={`group absolute z-20 cursor-text whitespace-pre border border-dashed ${
                                edit.value === ''
                                  ? 'border-red-300 hover:border-red-500'
                                  : 'border-blue-400/60 hover:border-blue-600'
                              }`}
                              style={{
                                left: `${edit.x * zoom}px`,
                                top: `${topPos}px`,
                                minWidth: `${edit.width * zoom}px`,
                                minHeight: `${edit.height * zoom}px`,
                                fontSize: `${edit.fontSize * zoom}px`,
                                fontFamily: CSS_FONT_MAP[edit.fontFamily] || CSS_FONT_MAP.helvetica,
                                fontWeight: edit.isBold ? 'bold' : 'normal',
                                fontStyle: edit.isItalic ? 'italic' : 'normal',
                                color: edit.color,
                                backgroundColor:
                                  edit.value === '' || !showMask
                                    ? 'transparent'
                                    : edit.bgColor || '#ffffff',
                                lineHeight: 1.15,
                              }}
                            >
                              {edit.value === '' ? (
                                <span className="text-[10px] text-red-500 opacity-0 group-hover:opacity-100 px-1 font-sans">
                                  (deleted)
                                </span>
                              ) : (
                                edit.value
                              )}
                              <button
                                type="button"
                                onMouseDown={(e) => e.stopPropagation()}
                                onClick={(e) => revertTextEdit(e, edit.id)}
                                title="Revert to original text"
                                className="absolute -top-3 -right-3 bg-white border border-gray-300 text-gray-600 hover:text-[#E5322D] rounded-full p-1 opacity-0 group-hover:opacity-100 shadow cursor-pointer"
                              >
                                <RotateCcw size={11} />
                              </button>
                            </div>
                          )}
                        </React.Fragment>
                      );
                    })}

                    {/* LAYER 3: Draggable Overlay Elements (Add Text, Images, Shapes, Signatures) */}
                    {elements
                      .filter(
                        (el) =>
                          el.page === currentPage && el.fileIndex === activeFileIndex
                      )
                      .map((el) => (
                        <Rnd
                          key={el.id}
                          bounds="parent"
                          position={{ x: el.x * zoom, y: el.y * zoom }}
                          size={{ width: el.width * zoom, height: el.height * zoom }}
                          onDragStop={(_, d) =>
                            updateElement(el.id, { x: d.x / zoom, y: d.y / zoom })
                          }
                          onResizeStop={(_, __, ref, ___, position) =>
                            updateElement(el.id, {
                              width: ref.offsetWidth / zoom,
                              height: ref.offsetHeight / zoom,
                              x: position.x / zoom,
                              y: position.y / zoom,
                            })
                          }
                          onMouseDown={(e) => handleSelectElement(e, el)}
                          className={`group absolute z-20 touch-none ${
                            el.type === 'redact'
                              ? 'bg-black'
                              : el.type === 'rect'
                              ? 'border-2'
                              : el.type === 'circle'
                              ? 'border-2 rounded-full'
                              : ''
                          } ${
                            activeElementId === el.id
                              ? 'ring-2 ring-blue-500 border border-dashed border-gray-500'
                              : el.type === 'rect' || el.type === 'circle'
                              ? ''
                              : 'border-2 border-transparent hover:border-gray-400'
                          }`}
                          style={{
                            borderColor:
                              el.type === 'rect' || el.type === 'circle'
                                ? el.color
                                : undefined,
                            backgroundColor:
                              el.type === 'highlight'
                                ? el.color
                                : el.type === 'replaceText'
                                ? el.useBgMask !== false
                                  ? el.bgColor
                                  : 'transparent'
                                : undefined,
                            opacity: el.type === 'highlight' ? 0.5 : 1,
                            pointerEvents: editorMode === 'editText' ? 'none' : 'auto',
                          }}
                        >
                          <button
                            type="button"
                            onClick={(e) => deleteElement(e, el.id)}
                            aria-label="Remove element"
                            className={`absolute -top-3 -right-3 bg-white border border-gray-300 text-gray-600 rounded-full p-1 hover:text-[#E5322D] shadow-sm z-30 transition cursor-pointer ${
                              activeElementId === el.id
                                ? 'opacity-100'
                                : 'opacity-0 group-hover:opacity-100'
                            }`}
                          >
                            <X size={12} />
                          </button>

                          {el.isImage && el.imgData ? (
                            <img
                              src={el.imgData}
                              alt="Annotation"
                              className="w-full h-full object-contain pointer-events-none"
                            />
                          ) : el.type === 'signature' ? (
                            <div
                              className="w-full h-full flex items-center justify-center text-center overflow-hidden pointer-events-none select-none px-1"
                              style={{
                                fontFamily: `"${el.fontStyle}", cursive, sans-serif`,
                                fontSize: `${Math.min(40, Math.max(14, el.height * 0.55)) * zoom}px`,
                                color: el.color,
                              }}
                            >
                              {el.value}
                            </div>
                          ) : el.type === 'text' || el.type === 'replaceText' ? (
                            <textarea
                              value={el.value}
                              onChange={(e) =>
                                updateElement(el.id, { value: e.target.value })
                              }
                              className="w-full h-full bg-transparent outline-none resize-none overflow-hidden px-1"
                              style={{
                                fontSize: `${(Number(el.size) || 12) * zoom}px`,
                                fontFamily: CSS_FONT_MAP[el.fontFamily] || CSS_FONT_MAP.helvetica,
                                color: el.color,
                                fontWeight: el.isBold ? 'bold' : 'normal',
                                fontStyle: el.isItalic ? 'italic' : 'normal',
                                lineHeight: '1.2',
                              }}
                            />
                          ) : null}
                        </Rnd>
                      ))}
                  </div>
                </div>
              </div>

              {/* Right Sidebar: Properties */}
              <aside
                className={`w-full lg:w-[280px] bg-white flex-col h-full shrink-0 border-l border-gray-200 shadow-[-5px_0_15px_rgba(0,0,0,0.05)] z-20 ${
                  mobileView === 'tools' ? 'flex absolute inset-0' : 'hidden lg:flex'
                }`}
              >
                <div className="flex justify-between items-center p-4 border-b border-gray-200 bg-gray-50">
                  <h2 className="text-base font-bold text-gray-800">Properties</h2>
                  <button
                    type="button"
                    onClick={() =>
                      mobileView === 'tools' ? setMobileView('pdf') : closeEditor()
                    }
                    aria-label={mobileView === 'tools' ? 'Close properties' : 'Close editor'}
                    className="text-gray-400 hover:text-[#E5322D] cursor-pointer"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="p-4 overflow-y-auto flex-grow space-y-5">
                  {files.length > 1 && (
                    <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                      <label
                        htmlFor="active-file-select"
                        className="block text-xs font-bold text-gray-500 uppercase mb-2"
                      >
                        Switch File
                      </label>
                      <select
                        id="active-file-select"
                        value={activeFileIndex}
                        onChange={(e) => {
                          commitActiveTextEdit();
                          setActiveFileIndex(Number(e.target.value));
                          setActiveElementId(null);
                          setCurrentPage(1);
                        }}
                        className="w-full border border-gray-300 rounded p-2 text-xs font-bold text-gray-800 bg-white outline-none"
                      >
                        {files.map((f, i) => (
                          <option key={i} value={i}>
                            {f.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Active Mode Indicator */}
                  <div className="bg-gray-50 p-3 rounded-lg border border-gray-200 text-xs text-gray-700">
                    <p className="font-bold text-gray-900 mb-1">
                      Mode:{' '}
                      <span className="text-[#E5322D]">
                        {editorMode === 'editText' ? 'Edit Existing Text' : 'Add / Move Overlays'}
                      </span>
                    </p>
                    <p className="text-[11px] text-gray-500 leading-relaxed">
                      {editorMode === 'editText'
                        ? 'Click any detected line on the PDF to edit or clear it inline.'
                        : 'Click and drag placed items. Switch back to Edit Text to edit original PDF lines.'}
                    </p>
                  </div>

                  {/* Text Formatting */}
                  <div className="bg-gray-50 p-3 rounded-lg border border-gray-200 space-y-3">
                    <p className="text-xs font-bold text-gray-500 uppercase">
                      Text Formatting
                    </p>

                    <div>
                      <label
                        htmlFor="font-family-select"
                        className="block text-xs font-bold text-gray-700 mb-1"
                      >
                        Font Family
                      </label>
                      <select
                        id="font-family-select"
                        value={fontFamily}
                        onChange={(e) => handlePropChange('fontFamily', e.target.value)}
                        className="w-full border border-gray-300 rounded p-1.5 text-xs font-semibold bg-white outline-none"
                      >
                        <option value="helvetica">Helvetica / Sans-serif</option>
                        <option value="times">Times Roman / Serif</option>
                        <option value="courier">Courier / Monospace</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handlePropChange('isBold', !isBold)}
                        aria-pressed={isBold}
                        className={`flex-1 py-1.5 rounded text-xs font-bold flex items-center justify-center gap-1 transition cursor-pointer ${
                          isBold
                            ? 'bg-gray-800 text-white'
                            : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                      >
                        <Bold size={14} /> Bold
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePropChange('isItalic', !isItalic)}
                        aria-pressed={isItalic}
                        className={`flex-1 py-1.5 rounded text-xs font-bold italic transition cursor-pointer ${
                          isItalic
                            ? 'bg-gray-800 text-white'
                            : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                      >
                        I  Italic
                      </button>
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-xs font-bold text-gray-700">Size</span>
                        <span className="text-xs font-bold text-gray-500">{textSize}px</span>
                      </div>
                      <input
                        type="range"
                        min="6"
                        max="72"
                        value={textSize}
                        onChange={(e) => handlePropChange('size', Number(e.target.value))}
                        className="w-full accent-[#E5322D]"
                      />
                    </div>
                  </div>

                  {/* Text / Shape Color */}
                  <div>
                    <p className="text-xs font-bold text-gray-800 mb-2 flex items-center gap-1.5">
                      <Palette size={14} className="text-[#E5322D]" /> Text / Shape Color
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      {TEXT_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => handlePropChange('color', c)}
                          aria-label={`Select color ${c}`}
                          style={{ backgroundColor: c }}
                          className={`w-6 h-6 rounded-full border border-gray-300 transition-transform cursor-pointer ${
                            toolColor.toLowerCase() === c.toLowerCase()
                              ? 'scale-110 ring-2 ring-offset-2 ring-gray-400'
                              : 'hover:scale-105'
                          }`}
                        />
                      ))}
                      <input
                        type="color"
                        value={toolColor}
                        onChange={(e) => handlePropChange('color', e.target.value)}
                        title="Custom text color"
                        className="w-7 h-7 p-0 border border-gray-300 rounded cursor-pointer bg-white"
                      />
                    </div>
                  </div>

                  {/* Background Mask Color + On/Off Toggle */}
                  <div>
                    <p className="text-xs font-bold text-gray-800 mb-2 flex items-center gap-1.5">
                      <Square size={14} className="text-[#E5322D]" /> Background Match Color
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handlePropChange('useBgMask', !boxBgEnabled)}
                        className={`text-xs font-bold px-2.5 py-1.5 rounded-lg border transition cursor-pointer shrink-0 ${
                          boxBgEnabled
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-gray-100 text-gray-700 border-gray-300'
                        }`}
                      >
                        {boxBgEnabled ? 'BG On' : 'No Patch'}
                      </button>
                      <input
                        type="color"
                        value={boxBgColor}
                        onChange={(e) => handlePropChange('bgColor', e.target.value)}
                        aria-label="Pick background mask color"
                        className="w-9 h-9 p-0 border border-gray-300 rounded cursor-pointer bg-white shrink-0"
                      />
                      <span className="text-[11px] font-medium text-gray-500 leading-tight">
                        Toggle off if you see a patch
                      </span>
                    </div>
                  </div>

                  {/* Highlight Color */}
                  <div>
                    <p className="text-xs font-bold text-gray-800 mb-2 flex items-center gap-1.5">
                      <Highlighter size={14} className="text-[#E5322D]" /> Highlight Color
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {HIGHLIGHT_COLORS.map((c) => (
                        <button
                          key={c.name}
                          type="button"
                          onClick={() => handlePropChange('highlightColor', c.hex)}
                          aria-label={`Highlight ${c.name}`}
                          style={{ backgroundColor: c.hex }}
                          className={`w-6 h-6 rounded-sm border border-gray-200 transition-transform cursor-pointer ${
                            highlightColor === c.hex
                              ? 'scale-110 ring-2 ring-offset-2 ring-gray-400'
                              : 'hover:scale-105'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Edits List Reset */}
                  {currentPageTextEdits.length > 0 && (
                    <div className="border-t border-gray-200 pt-4">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-xs font-bold text-gray-500 uppercase">
                          Page {currentPage} Text Edits ({currentPageTextEdits.length})
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setTextEdits((prev) =>
                              prev.filter(
                                (item) =>
                                  !(
                                    item.page === currentPage &&
                                    item.fileIndex === activeFileIndex
                                  )
                              )
                            );
                            setActiveTextEditId(null);
                          }}
                          className="text-[11px] font-bold text-red-600 hover:underline cursor-pointer"
                        >
                          Revert Page
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Signature & Stamp Controls */}
                  <div className="border-t border-gray-200 pt-4 space-y-2">
                    <p className="text-xs font-bold text-gray-500 uppercase mb-2">
                      Signatures & Stamps
                    </p>
                    <button
                      type="button"
                      onClick={() => addElement('signature')}
                      className="w-full bg-white border border-gray-300 text-gray-800 py-2 rounded-lg text-xs font-bold hover:bg-gray-50 dark:hover:bg-slate-700 flex items-center justify-center gap-2 transition cursor-pointer"
                    >
                      <PenTool size={14} /> Add Signature
                    </button>
                    <button
                      type="button"
                      onClick={() => addElement('stamp')}
                      className="w-full bg-white border border-gray-300 text-gray-800 py-2 rounded-lg text-xs font-bold hover:bg-gray-50 dark:hover:bg-slate-700 flex items-center justify-center gap-2 transition cursor-pointer"
                    >
                      <Stamp size={14} /> Add Stamp
                    </button>
                  </div>
                </div>
              </aside>
            </div>

            {/* Mobile Bottom Navigation */}
            <div className="lg:hidden flex border-t border-gray-200 bg-white h-14 shrink-0 shadow-[0_-5px_10px_rgba(0,0,0,0.05)] z-30">
              <button
                type="button"
                onClick={() => setMobileView('pages')}
                className={`flex-1 flex flex-col items-center justify-center gap-1 font-bold text-[10px] cursor-pointer ${
                  mobileView === 'pages' ? 'text-[#E5322D] bg-red-50' : 'text-gray-500'
                }`}
              >
                <FileText size={16} /> Pages
              </button>
              <button
                type="button"
                onClick={() => setMobileView('pdf')}
                className={`flex-1 flex flex-col items-center justify-center gap-1 font-bold text-[10px] cursor-pointer ${
                  mobileView === 'pdf' ? 'text-[#E5322D] bg-red-50' : 'text-gray-500'
                }`}
              >
                <Monitor size={16} /> Editor
              </button>
              <button
                type="button"
                onClick={() => setMobileView('tools')}
                className={`flex-1 flex flex-col items-center justify-center gap-1 font-bold text-[10px] cursor-pointer ${
                  mobileView === 'tools' ? 'text-[#E5322D] bg-red-50' : 'text-gray-500'
                }`}
              >
                <Settings size={16} /> Tools
              </button>
              <button
                type="button"
                onClick={saveAndDownload}
                disabled={isProcessing}
                className="flex-1 flex flex-col items-center justify-center gap-1 font-bold text-[10px] text-white bg-[#E5322D] disabled:opacity-60 cursor-pointer"
              >
                {isProcessing ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                Export
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: IN-PAGE LIVE PREVIEW + MANUAL DOWNLOAD */}
        {step === 4 && (
          <div className="max-w-4xl w-full mx-auto px-4 py-10 text-center">
            <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 sm:p-8">
              <div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 size={32} className="text-green-600" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2 tracking-tight">
                Your Edited PDF is Ready!
              </h2>
              <p className="text-sm text-gray-600 mb-6">
                Inspect the live rendered preview below, or download the file directly to your
                device.
              </p>

              <div className="flex flex-wrap justify-center gap-3 mb-6">
                {downloadUrl && (
                  <a
                    href={downloadUrl}
                    download={downloadName || 'Edited_Document.pdf'}
                    className="inline-flex items-center gap-2 bg-[#E5322D] hover:bg-red-700 text-white font-bold px-6 py-3 rounded-xl shadow-sm transition"
                  >
                    <Download size={18} /> Download PDF
                  </a>
                )}
                <button
                  type="button"
                  onClick={closeEditor}
                  className="inline-flex items-center gap-2 bg-gray-900 hover:bg-black text-white font-bold px-6 py-3 rounded-xl transition cursor-pointer"
                >
                  <RefreshCw size={17} /> Edit Another File
                </button>
              </div>
              <ChainActions
  fileUrl={downloadUrl}
  fileName={downloadName || 'Edited_Document.pdf'}
  currentTool="edit-pdf"
                />
              {downloadUrl && workerReady && (
                <div className="w-full max-h-[60vh] overflow-auto bg-gray-200 dark:bg-slate-900 border border-gray-300 rounded-xl p-3 sm:p-5 mb-6 flex flex-col items-center gap-4">
                  <Document
                    file={downloadUrl}
                    onLoadSuccess={({ numPages: total }) => setPreviewPages(total)}
                    loading={<p className="text-sm text-gray-600 py-6">Rendering live preview...</p>}
                    error={
                      <p className="text-sm text-red-600 py-6">
                        Preview could not load. Please use the Download PDF button above.
                      </p>
                    }
                  >
                    {Array.from({ length: previewPages || 0 }, (_, idx) => (
                      <div
                        key={idx}
                        className="shadow-md mb-4 inline-block"
                        style={{ backgroundColor: '#ffffff' }}
                      >
                        <Page
                          pageNumber={idx + 1}
                          width={previewWidth}
                          renderTextLayer={false}
                          renderAnnotationLayer={false}
                        />
                      </div>
                    ))}
                  </Document>
                </div>
              )}

              <div className="flex flex-wrap justify-center gap-4 text-xs font-semibold text-gray-600 pt-4 border-t border-gray-100">
                <Link href="/protect-pdf" className="hover:text-[#E5322D] transition">
                  Protect with Password →
                </Link>
                <Link href="/compress-pdf" className="hover:text-[#E5322D] transition">
                  Compress PDF →
                </Link>
                <Link href="/pdf-to-word" className="hover:text-[#E5322D] transition">
                  Convert to Word →
                </Link>
              </div>
            </div>
          </div>
        )}
      </main>

      {step !== 2 && <Footer />}

      {/* FREEHAND DRAW MODAL */}
      {showDrawModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b border-gray-200 bg-gray-50">
              <h3 className="font-bold text-gray-800 text-base">Freehand Draw</h3>
              <button
                type="button"
                onClick={() => setShowDrawModal(false)}
                aria-label="Close draw dialog"
                className="text-gray-400 hover:text-red-500 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-4 flex flex-col items-center">
              <canvas
                ref={drawCanvasRef}
                onMouseDown={(e) => startDrawing(e, drawCanvasRef.current, 'freehand')}
                onMouseMove={(e) => draw(e, drawCanvasRef.current, 'freehand')}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                onTouchStart={(e) => startDrawing(e, drawCanvasRef.current, 'freehand')}
                onTouchMove={(e) => draw(e, drawCanvasRef.current, 'freehand')}
                onTouchEnd={stopDrawing}
                className="w-full h-44 sm:h-48 border border-gray-300 rounded-lg cursor-crosshair shadow-inner touch-none"
                style={{ backgroundColor: '#ffffff' }}
                width={440}
                height={200}
              />
              <div className="flex justify-between w-full mt-3">
                <button
                  type="button"
                  onClick={() => clearCanvas(drawCanvasRef.current, 'freehand')}
                  className="text-sm font-bold text-gray-500 hover:text-[#E5322D] cursor-pointer"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={saveFreehandDraw}
                  className="bg-[#E5322D] text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-red-700 cursor-pointer"
                >
                  Add to PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SIGNATURE & STAMP MODAL */}
      {showSignatureModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-[760px] max-h-[95vh] flex flex-col rounded-xl shadow-2xl overflow-hidden">
            <div className="flex justify-between items-center bg-gray-50 border-b border-gray-200 p-4 shrink-0">
              <h3 className="text-lg font-bold text-gray-800">
                Configure Signature & Stamp
              </h3>
              <button
                type="button"
                onClick={() => setShowSignatureModal(false)}
                className="text-gray-500 hover:text-[#E5322D] border border-gray-200 px-3 py-1 rounded-md text-xs font-bold bg-white shadow-sm cursor-pointer"
              >
                Cancel
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex-grow">
              {hTab === 'Signature' && (
                <div className="flex flex-col sm:flex-row gap-4 mb-4">
                  <div className="flex-grow">
                    <label
                      htmlFor="sig-full-name"
                      className="block text-xs font-bold text-gray-700 mb-1.5"
                    >
                      Full name
                    </label>
                    <input
                      id="sig-full-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full border border-gray-300 rounded-lg p-2.5 bg-gray-50 focus:bg-white focus:ring-1 focus:ring-[#E5322D] outline-none text-gray-800 text-sm"
                    />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-gray-700 mb-1.5">Ink Color</p>
                    <div className="flex items-center gap-2 h-10">
                      {['#1E3A8A', '#000000', '#E5322D', '#065F46'].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setSigColor(c)}
                          aria-label={`Signature color ${c}`}
                          style={{ backgroundColor: c }}
                          className={`w-7 h-7 rounded-full border border-gray-300 cursor-pointer ${
                            sigColor === c ? 'ring-2 ring-offset-2 ring-gray-500' : ''
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex border-b border-gray-200">
                <button
                  type="button"
                  onClick={() => setHTab('Signature')}
                  className={`px-5 py-2.5 font-bold text-xs sm:text-sm flex items-center gap-2 border-b-2 cursor-pointer ${
                    hTab === 'Signature'
                      ? 'text-[#E5322D] border-[#E5322D]'
                      : 'text-gray-500 border-transparent hover:text-gray-800'
                  }`}
                >
                  <PenTool size={14} /> Signature
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHTab('Stamp');
                    setVTab('Upload');
                  }}
                  className={`px-5 py-2.5 font-bold text-xs sm:text-sm flex items-center gap-2 border-b-2 cursor-pointer ${
                    hTab === 'Stamp'
                      ? 'text-[#E5322D] border-[#E5322D]'
                      : 'text-gray-500 border-transparent hover:text-gray-800'
                  }`}
                >
                  <Stamp size={14} /> Company Stamp
                </button>
              </div>

              <div className="bg-gray-100 rounded-b-xl flex flex-col md:flex-row min-h-[250px] border border-gray-200 border-t-0">
                {hTab === 'Signature' && (
                  <div className="w-full md:w-16 bg-gray-200 border-b md:border-b-0 md:border-r border-gray-300 flex flex-row md:flex-col shrink-0">
                    <button
                      type="button"
                      onClick={() => setVTab('Type')}
                      title="Type Signature"
                      className={`py-3 flex-1 md:flex-none flex justify-center border-b-4 md:border-b-0 md:border-l-4 transition-colors cursor-pointer ${
                        vTab === 'Type'
                          ? 'bg-gray-100 border-[#E5322D] text-[#E5322D]'
                          : 'border-transparent text-gray-500 hover:text-gray-800'
                      }`}
                    >
                      <Type size={18} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setVTab('Draw')}
                      title="Draw Signature"
                      className={`py-3 flex-1 md:flex-none flex justify-center border-b-4 md:border-b-0 md:border-l-4 transition-colors cursor-pointer ${
                        vTab === 'Draw'
                          ? 'bg-gray-100 border-[#E5322D] text-[#E5322D]'
                          : 'border-transparent text-gray-500 hover:text-gray-800'
                      }`}
                    >
                      <PenTool size={18} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setVTab('Upload')}
                      title="Upload Signature Image"
                      className={`py-3 flex-1 md:flex-none flex justify-center border-b-4 md:border-b-0 md:border-l-4 transition-colors cursor-pointer ${
                        vTab === 'Upload'
                          ? 'bg-gray-100 border-[#E5322D] text-[#E5322D]'
                          : 'border-transparent text-gray-500 hover:text-gray-800'
                      }`}
                    >
                      <Upload size={18} />
                    </button>
                  </div>
                )}

                <div className="flex-grow p-4 flex flex-col justify-center overflow-hidden">
                  {hTab === 'Signature' && vTab === 'Type' && (
                    <div className="flex flex-col gap-2 h-[220px] overflow-y-auto pr-1">
                      {SIGNATURE_FONTS.map((font, index) => (
                        <label
                          key={font}
                          className={`flex items-center gap-3 px-3 py-2.5 rounded-md cursor-pointer border ${
                            selectedStyle === index
                              ? 'bg-white border-[#E5322D] shadow-sm'
                              : 'border-transparent hover:bg-gray-50'
                          }`}
                        >
                          <input
                            type="radio"
                            checked={selectedStyle === index}
                            onChange={() => setSelectedStyle(index)}
                            className="w-4 h-4 accent-[#E5322D] shrink-0"
                          />
                          <span
                            className="text-2xl truncate"
                            style={{
                              fontFamily: `"${font}", cursive, sans-serif`,
                              color: sigColor,
                            }}
                          >
                            {fullName.trim() || 'Your Signature'}
                          </span>
                        </label>
                      ))}
                    </div>
                  )}

                  {hTab === 'Signature' && vTab === 'Draw' && (
                    <div className="flex flex-col items-center gap-2 w-full">
                      <canvas
                        ref={sigCanvasRef}
                        onMouseDown={(e) => startDrawing(e, sigCanvasRef.current, 'sig')}
                        onMouseMove={(e) => draw(e, sigCanvasRef.current, 'sig')}
                        onMouseUp={stopDrawing}
                        onMouseLeave={stopDrawing}
                        onTouchStart={(e) => startDrawing(e, sigCanvasRef.current, 'sig')}
                        onTouchMove={(e) => draw(e, sigCanvasRef.current, 'sig')}
                        onTouchEnd={stopDrawing}
                        className="w-full h-[180px] border border-gray-300 rounded cursor-crosshair shadow-inner touch-none"
                        style={{ backgroundColor: '#ffffff' }}
                        width={520}
                        height={200}
                      />
                      <div className="flex justify-between w-full text-xs text-gray-500 px-1">
                        <span>Draw inside the box</span>
                        <button
                          type="button"
                          onClick={() => clearCanvas(sigCanvasRef.current, 'sig')}
                          className="hover:text-[#E5322D] underline cursor-pointer"
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                  )}

                  {vTab === 'Upload' && (
                    <div className="h-full min-h-[190px] flex items-center justify-center border-2 border-dashed border-gray-300 bg-white rounded-lg p-4">
                      <div className="text-center flex flex-col items-center">
                        {hTab === 'Stamp' && uploadedStamp ? (
                          <>
                            <img
                              src={uploadedStamp}
                              alt="Uploaded stamp"
                              className="max-h-[130px] object-contain mb-3"
                            />
                            <button
                              type="button"
                              onClick={() => setUploadedStamp(null)}
                              className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                            >
                              Remove Stamp
                            </button>
                          </>
                        ) : hTab === 'Signature' && uploadedSig ? (
                          <>
                            <img
                              src={uploadedSig}
                              alt="Uploaded signature"
                              className="max-h-[130px] object-contain mb-3"
                            />
                            <button
                              type="button"
                              onClick={() => setUploadedSig(null)}
                              className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                            >
                              Remove Signature
                            </button>
                          </>
                        ) : (
                          <>
                            <input
                              type="file"
                              id="modal-sig-upload"
                              accept="image/*"
                              onChange={(e) =>
                                handleImageUpload(e, hTab === 'Stamp' ? 'stamp' : 'sig')
                              }
                              className="hidden"
                            />
                            <label
                              htmlFor="modal-sig-upload"
                              className="border border-[#E5322D] text-[#E5322D] font-bold px-5 py-2.5 rounded-lg hover:bg-red-50 cursor-pointer text-sm"
                            >
                              Upload {hTab === 'Stamp' ? 'Stamp' : 'Signature'} Image
                            </label>
                            <p className="text-xs text-gray-500 mt-2">
                              PNG with transparent background works best
                            </p>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={applyModalSettings}
                  className="bg-[#E5322D] hover:bg-red-700 text-white font-bold py-2.5 px-8 rounded-xl text-sm cursor-pointer"
                >
                  Apply
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-[110] px-5 py-3 rounded-xl shadow-lg text-white text-sm font-semibold ${
            toast.type === 'error' ? 'bg-red-600' : 'bg-green-600'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}

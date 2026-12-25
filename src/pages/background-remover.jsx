import React, { useState, useRef, useEffect, useCallback } from 'react';
import Head from 'next/head';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { removeBackground } from '@imgly/background-removal';
import {
  UploadCloud,
  Download,
  Palette,
  Sliders,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  X,
  Plus,
  Trash2,
  Sparkles,
  Archive,
  Eye,
  Eraser,
  Brush,
  Undo2,
  Redo2,
  RotateCw,
  FlipHorizontal2,
  FlipVertical2,
  Crop,
  Copy,
  Check,
  Wand2,
  Sun,
  Scissors,
  User,
  Box,
} from 'lucide-react';

const PAGE_URL = 'https://pdftools.suhelansari.tech/background-remover';

const MEDIAPIPE_WASM_URL =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm';
const MEDIAPIPE_SELFIE_MODEL =
  'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite';

const QUICK_COLORS = [
  { hex: '#FFFFFF', label: 'White (Passport)' },
  { hex: '#000000', label: 'Black' },
  { hex: '#3B82F6', label: 'Blue (Passport)' },
  { hex: '#EF4444', label: 'Red' },
  { hex: '#F1F5F9', label: 'Studio Gray' },
  { hex: '#10B981', label: 'Emerald' },
  { hex: '#F59E0B', label: 'Amber' },
  { hex: '#8B5CF6', label: 'Violet' },
  { hex: '#EC4899', label: 'Pink' },
  { hex: '#FEF3C7', label: 'Warm Cream' },
];

const PRESET_GRADIENTS = [
  { id: 'g1', colors: ['#667eea', '#764ba2'], name: 'Royal' },
  { id: 'g2', colors: ['#f093fb', '#f5576c'], name: 'Berry' },
  { id: 'g3', colors: ['#4facfe', '#00f2fe'], name: 'Ocean' },
  { id: 'g4', colors: ['#43e97b', '#38f9d7'], name: 'Mint' },
  { id: 'g5', colors: ['#fa709a', '#fee140'], name: 'Sunset' },
  { id: 'g6', colors: ['#0f172a', '#334155'], name: 'Slate' },
];

const SIZE_PRESETS = [
  { id: 'original', label: 'Original', w: '', h: '' },
  { id: 'passport-in', label: 'Passport (35×45mm)', w: 413, h: 531 },
  { id: 'square', label: 'E-Commerce 1:1', w: 1080, h: 1080 },
  { id: 'linkedin', label: 'Profile DP', w: 800, h: 800 },
  { id: 'youtube', label: 'YouTube 16:9', w: 1280, h: 720 },
  { id: 'story', label: 'Story 9:16', w: 1080, h: 1920 },
];

const CHECKERBOARD_STYLE = {
  backgroundImage:
    'url("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQBAMAAADt3eJSAAAAMElEQVQ4y2NgQAX8DIwg8n8QAwMMnBkYgAxi4yIokA1h4CKIIzYuAnKJAx8DDZwkAACAekM72iI2mAAAAABJRU5ErkJggg==")',
};

const DEFAULT_SETTINGS = {
  bgType: 'transparent',
  bgColor: '#FFFFFF',
  gradStart: '#667eea',
  gradEnd: '#764ba2',
  gradAngle: 135,
  customBgUrl: '',
  bgBlur: 0,
  bgFit: 'cover',

  // Edge & Matte Cleanup (removes ghosting / haze automatically)
  ghostCleanup: 150,

  // Subject transform & crop
  autoTrim: false,
  paddingPct: 0,
  rotation: 0,
  flipH: false,
  flipV: false,

  // Subject color match
  brightness: 100,
  contrast: 100,
  saturation: 100,

  // Effects
  shadowEnabled: false,
  shadowColor: '#000000',
  shadowBlur: 24,
  shadowOffsetX: 0,
  shadowOffsetY: 12,
  outlineEnabled: false,
  outlineColor: '#FFFFFF',
  outlineWidth: 12,
  featherEdges: false,
  featherAmount: 2,

  // Output & compression
  sizePreset: 'original',
  resizeWidth: '',
  resizeHeight: '',
  format: 'png',
  quality: 92,
  targetKb: '',
};

let cachedPersonSegmenter = null;

async function getPersonSegmenter() {
  if (cachedPersonSegmenter) return cachedPersonSegmenter;
  const { FilesetResolver, ImageSegmenter } = await import('@mediapipe/tasks-vision');
  const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_URL);
  cachedPersonSegmenter = await ImageSegmenter.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: MEDIAPIPE_SELFIE_MODEL,
      delegate: 'GPU',
    },
    runningMode: 'IMAGE',
    outputCategoryMask: false,
    outputConfidenceMasks: true,
  });
  return cachedPersonSegmenter;
}

function sanitizeBaseName(name = 'image') {
  const withoutExt = String(name).replace(/\.[^/.]+$/, '');
  const cleaned = withoutExt.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9._-]/g, '');
  return cleaned || 'image';
}

function formatSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function canvasToBlob(canvas, mimeType, qualityPct) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, qualityPct / 100);
  });
}

// Removes semi-transparent ghost/haze pixels (e.g. faded vehicles or shadows)
function cleanGhostAlpha(ctx, width, height, cutoff = 150) {
  if (!cutoff || cutoff <= 0) return;
  const imgData = ctx.getImageData(0, 0, width, height);
  const d = imgData.data;
  const low = Math.max(0, cutoff - 30);
  const high = Math.min(255, cutoff + 25);

  for (let i = 3; i < d.length; i += 4) {
    const a = d[i];
    if (a <= low) {
      d[i] = 0;
    } else if (a >= high) {
      d[i] = 255;
    } else {
      d[i] = Math.round(((a - low) / (high - low)) * 255);
    }
  }
  ctx.putImageData(imgData, 0, 0);
}

// Person-Only Hybrid Segmentation:
// Uses MediaPipe Selfie Segmenter to isolate ONLY humans (drops cars/bikes/walls),
// then intersects with @imgly isnet cutout for crisp hair & cloth edges.
async function runPersonOnlyRemoval(file, onProgress) {
  onProgress(10);
  const origUrl = URL.createObjectURL(file);
  const img = new window.Image();
  img.src = origUrl;

  try {
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error('Failed to load image.'));
    });

    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;

    onProgress(25);
    const segmenter = await getPersonSegmenter();
    const segResult = segmenter.segment(img);

    const masks = segResult?.confidenceMasks || [];
    const personMaskObj = masks.length > 1 ? masks[1] : masks[0];
    if (!personMaskObj) throw new Error('Person mask unavailable.');

    const maskFloats = personMaskObj.getAsFloat32Array();
    const maskW = personMaskObj.width;
    const maskH = personMaskObj.height;

    // Build smooth dilated person mask canvas so fine hair edges aren't clipped
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = maskW;
    maskCanvas.height = maskH;
    const mCtx = maskCanvas.getContext('2d');
    const maskImgData = mCtx.createImageData(maskW, maskH);
    const md = maskImgData.data;

    for (let i = 0; i < maskFloats.length; i += 1) {
      const conf = maskFloats[i];
      let alpha = 0;
      if (conf >= 0.48) alpha = 255;
      else if (conf > 0.22) alpha = Math.round(((conf - 0.22) / 0.26) * 255);
      const p = i * 4;
      md[p] = 255;
      md[p + 1] = 255;
      md[p + 2] = 255;
      md[p + 3] = alpha;
    }
    mCtx.putImageData(maskImgData, 0, 0);
    if (typeof segResult.close === 'function') segResult.close();

    // Scale mask to full image resolution with slight feather
    const fullMaskCanvas = document.createElement('canvas');
    fullMaskCanvas.width = w;
    fullMaskCanvas.height = h;
    const fmCtx = fullMaskCanvas.getContext('2d');
    fmCtx.filter = 'blur(2px)';
    fmCtx.drawImage(maskCanvas, 0, 0, w, h);
    fmCtx.filter = 'none';

    onProgress(50);

    // Run high-accuracy isnet cutout for crisp edges, then gate it with the person mask
    let isnetBlob = null;
    try {
      isnetBlob = await removeBackground(file, {
        model: 'isnet',
        output: { format: 'image/png', quality: 1 },
        progress: (_k, cur, tot) => {
          if (tot) onProgress(50 + Math.round((cur / tot) * 45));
        },
      });
    } catch {
      isnetBlob = null;
    }

    const outCanvas = document.createElement('canvas');
    outCanvas.width = w;
    outCanvas.height = h;
    const oCtx = outCanvas.getContext('2d');

    if (isnetBlob) {
      const cutUrl = URL.createObjectURL(isnetBlob);
      const cutImg = new window.Image();
      cutImg.src = cutUrl;
      await new Promise((res) => {
        cutImg.onload = res;
        cutImg.onerror = res;
      });
      URL.revokeObjectURL(cutUrl);

      oCtx.drawImage(cutImg, 0, 0, w, h);
      // Keep only pixels inside the person mask (removes Bolero/cars/background objects)
      oCtx.globalCompositeOperation = 'destination-in';
      oCtx.drawImage(fullMaskCanvas, 0, 0, w, h);
      oCtx.globalCompositeOperation = 'source-over';
    } else {
      // Fallback: pure MediaPipe cutout
      oCtx.drawImage(img, 0, 0, w, h);
      oCtx.globalCompositeOperation = 'destination-in';
      oCtx.drawImage(fullMaskCanvas, 0, 0, w, h);
      oCtx.globalCompositeOperation = 'source-over';
    }

    onProgress(98);
    return await canvasToBlob(outCanvas, 'image/png', 100);
  } finally {
    URL.revokeObjectURL(origUrl);
  }
}

async function runObjectRemoval(file, modelName, onProgress) {
  try {
    return await removeBackground(file, {
      model: modelName,
      output: { format: 'image/png', quality: 1 },
      progress: (_k, cur, tot) => {
        if (tot) onProgress(Math.min(99, Math.round((cur / tot) * 100)));
      },
    });
  } catch {
    return await removeBackground(file, {
      progress: (_k, cur, tot) => {
        if (tot) onProgress(Math.min(99, Math.round((cur / tot) * 100)));
      },
    });
  }
}

function findAlphaBounds(canvas) {
  const { width, height } = canvas;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || !width || !height) return { x: 0, y: 0, w: width, h: height };
  const data = ctx.getImageData(0, 0, width, height).data;

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] > 12) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return { x: 0, y: 0, w: width, h: height };
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

function createSilhouetteCanvas(sourceCanvas, color) {
  const sil = document.createElement('canvas');
  sil.width = sourceCanvas.width;
  sil.height = sourceCanvas.height;
  const sCtx = sil.getContext('2d');
  if (!sCtx) return sil;
  sCtx.drawImage(sourceCanvas, 0, 0);
  sCtx.globalCompositeOperation = 'source-in';
  sCtx.fillStyle = color;
  sCtx.fillRect(0, 0, sil.width, sil.height);
  return sil;
}

async function renderCompositeBlob(cutoutBlob, settings) {
  const fgUrl = URL.createObjectURL(cutoutBlob);
  const img = new window.Image();
  img.src = fgUrl;

  try {
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error('Failed to decode cutout image.'));
    });

    const rotRad = ((settings.rotation % 360) * Math.PI) / 180;
    const isQuarterTurn = Math.abs(settings.rotation % 180) === 90;
    const rawW = isQuarterTurn ? img.height : img.width;
    const rawH = isQuarterTurn ? img.width : img.height;

    const rawCanvas = document.createElement('canvas');
    rawCanvas.width = Math.max(1, rawW);
    rawCanvas.height = Math.max(1, rawH);
    const rawCtx = rawCanvas.getContext('2d', { willReadFrequently: true });
    if (!rawCtx) throw new Error('Canvas unavailable.');

    const filters = [];
    if (settings.brightness !== 100) filters.push(`brightness(${settings.brightness}%)`);
    if (settings.contrast !== 100) filters.push(`contrast(${settings.contrast}%)`);
    if (settings.saturation !== 100) filters.push(`saturate(${settings.saturation}%)`);
    if (settings.featherEdges && settings.featherAmount > 0) {
      filters.push(`blur(${settings.featherAmount * 0.5}px)`);
    }
    rawCtx.filter = filters.length ? filters.join(' ') : 'none';

    rawCtx.save();
    rawCtx.translate(rawCanvas.width / 2, rawCanvas.height / 2);
    rawCtx.rotate(rotRad);
    rawCtx.scale(settings.flipH ? -1 : 1, settings.flipV ? -1 : 1);
    rawCtx.drawImage(img, -img.width / 2, -img.height / 2);
    rawCtx.restore();
    rawCtx.filter = 'none';

    // Automatic Ghost/Haze Alpha Cleanup
    if (settings.ghostCleanup > 0) {
      cleanGhostAlpha(rawCtx, rawCanvas.width, rawCanvas.height, settings.ghostCleanup);
    }

    let subjectCanvas = rawCanvas;
    if (settings.autoTrim) {
      const b = findAlphaBounds(rawCanvas);
      const trimmed = document.createElement('canvas');
      trimmed.width = Math.max(1, b.w);
      trimmed.height = Math.max(1, b.h);
      const tCtx = trimmed.getContext('2d');
      if (tCtx) tCtx.drawImage(rawCanvas, b.x, b.y, b.w, b.h, 0, 0, b.w, b.h);
      subjectCanvas = trimmed;
    }

    const parsedW = parseInt(settings.resizeWidth, 10);
    const parsedH = parseInt(settings.resizeHeight, 10);
    let outW = subjectCanvas.width;
    let outH = subjectCanvas.height;

    if (parsedW > 0 && !(parsedH > 0)) {
      outW = parsedW;
      outH = Math.max(1, Math.round(subjectCanvas.height * (parsedW / subjectCanvas.width)));
    } else if (!(parsedW > 0) && parsedH > 0) {
      outH = parsedH;
      outW = Math.max(1, Math.round(subjectCanvas.width * (parsedH / subjectCanvas.height)));
    } else if (parsedW > 0 && parsedH > 0) {
      outW = parsedW;
      outH = parsedH;
    }

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Output canvas unavailable.');

    // Background Layer
    if (settings.bgType === 'color') {
      ctx.fillStyle = settings.bgColor || '#FFFFFF';
      ctx.fillRect(0, 0, outW, outH);
    } else if (settings.bgType === 'gradient') {
      const rad = ((Number(settings.gradAngle) || 135) * Math.PI) / 180;
      const cx = outW / 2;
      const cy = outH / 2;
      const len = Math.hypot(outW, outH) / 2;
      const grad = ctx.createLinearGradient(
        cx - Math.cos(rad) * len,
        cy - Math.sin(rad) * len,
        cx + Math.cos(rad) * len,
        cy + Math.sin(rad) * len
      );
      grad.addColorStop(0, settings.gradStart || '#667eea');
      grad.addColorStop(1, settings.gradEnd || '#764ba2');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, outW, outH);
    } else if (settings.bgType === 'image' && settings.customBgUrl) {
      const bgImg = new window.Image();
      bgImg.src = settings.customBgUrl;
      const loaded = await new Promise((resolve) => {
        bgImg.onload = () => resolve(true);
        bgImg.onerror = () => resolve(false);
      });
      if (loaded && bgImg.width && bgImg.height) {
        if (settings.bgBlur > 0) ctx.filter = `blur(${settings.bgBlur}px)`;
        const canvasRatio = outW / outH;
        const imgRatio = bgImg.width / bgImg.height;
        const useCover = settings.bgFit !== 'contain';
        let dw, dh, ox, oy;
        if ((useCover && canvasRatio > imgRatio) || (!useCover && canvasRatio < imgRatio)) {
          dw = outW;
          dh = outW / imgRatio;
          ox = 0;
          oy = (outH - dh) / 2;
        } else {
          dh = outH;
          dw = outH * imgRatio;
          ox = (outW - dw) / 2;
          oy = 0;
        }
        ctx.drawImage(bgImg, ox, oy, dw, dh);
        ctx.filter = 'none';
      }
    } else if (settings.format === 'jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, outW, outH);
    }

    const padPxX = (outW * (Number(settings.paddingPct) || 0)) / 100;
    const padPxY = (outH * (Number(settings.paddingPct) || 0)) / 100;
    const availW = Math.max(10, outW - padPxX * 2);
    const availH = Math.max(10, outH - padPxY * 2);
    const scale = Math.min(availW / subjectCanvas.width, availH / subjectCanvas.height);
    const drawW = subjectCanvas.width * scale;
    const drawH = subjectCanvas.height * scale;
    const drawX = (outW - drawW) / 2;
    const drawY = (outH - drawH) / 2;

    if (settings.outlineEnabled && settings.outlineWidth > 0) {
      const sil = createSilhouetteCanvas(subjectCanvas, settings.outlineColor || '#FFFFFF');
      const r = Number(settings.outlineWidth);
      ctx.save();
      if (settings.shadowEnabled) {
        ctx.shadowColor = settings.shadowColor;
        ctx.shadowBlur = settings.shadowBlur;
        ctx.shadowOffsetX = settings.shadowOffsetX;
        ctx.shadowOffsetY = settings.shadowOffsetY;
      }
      for (let i = 0; i < 16; i += 1) {
        const a = (i / 16) * Math.PI * 2;
        ctx.drawImage(sil, drawX + Math.cos(a) * r, drawY + Math.sin(a) * r, drawW, drawH);
      }
      ctx.restore();
    }

    ctx.save();
    if (settings.shadowEnabled && !settings.outlineEnabled) {
      ctx.shadowColor = settings.shadowColor;
      ctx.shadowBlur = settings.shadowBlur;
      ctx.shadowOffsetX = settings.shadowOffsetX;
      ctx.shadowOffsetY = settings.shadowOffsetY;
    }
    ctx.drawImage(subjectCanvas, drawX, drawY, drawW, drawH);
    ctx.restore();

    const targetNum = Number(settings.targetKb);
    const effectiveFormat = settings.format === 'png' && targetNum > 0 ? 'webp' : settings.format;
    const mimeType =
      effectiveFormat === 'png'
        ? 'image/png'
        : effectiveFormat === 'webp'
        ? 'image/webp'
        : 'image/jpeg';

    let resultBlob = null;
    if (targetNum > 0) {
      const targetBytes = targetNum * 1024;
      let minQ = 0.06;
      let maxQ = 1.0;
      let curQ = 0.8;
      for (let i = 0; i < 8; i += 1) {
        resultBlob = await canvasToBlob(canvas, mimeType, curQ * 100);
        if (!resultBlob) break;
        if (resultBlob.size > targetBytes) maxQ = curQ;
        else minQ = curQ;
        curQ = (minQ + maxQ) / 2;
      }
    } else {
      resultBlob = await canvasToBlob(canvas, mimeType, settings.quality);
    }

    return { blob: resultBlob, ext: effectiveFormat, width: outW, height: outH };
  } finally {
    URL.revokeObjectURL(fgUrl);
  }
}

export default function BackgroundRemover() {
  // AI Mode: 'person' (MediaPipe + isnet hybrid) | 'object' (isnet HD) | 'fast' (isnet_fp16)
  const [aiMode, setAiMode] = useState('person');

  const [items, setItems] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  const [finalPreviewUrl, setFinalPreviewUrl] = useState('');
  const [finalSizeBytes, setFinalSizeBytes] = useState(0);
  const [finalDims, setFinalDims] = useState({ width: 0, height: 0 });
  const [showCompare, setShowCompare] = useState(true);
  const [sliderPos, setSliderPos] = useState(50);

  const [activeTab, setActiveTab] = useState('background');
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  // Brush refinement
  const [isBrushMode, setIsBrushMode] = useState(false);
  const [brushTool, setBrushTool] = useState('erase');
  const [brushSize, setBrushSize] = useState(32);
  const [brushHistoryCount, setBrushHistoryCount] = useState({ undo: 0, redo: 0 });
  const brushCanvasRef = useRef(null);
  const origOffscreenRef = useRef(null);
  const brushUndoRef = useRef([]);
  const brushRedoRef = useRef([]);
  const isPaintingRef = useRef(false);

  const [isZipping, setIsZipping] = useState(false);
  const [copiedPng, setCopiedPng] = useState(false);
  const [toast, setToast] = useState(null);

  const fileInputRef = useRef(null);
  const customBgInputRef = useRef(null);
  const isWorkerRunningRef = useRef(false);
  const itemsRef = useRef([]);
  const finalPreviewRef = useRef('');
  const customBgRef = useRef('');
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  }, []);

  const updateSettings = useCallback((patch) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    return () => {
      itemsRef.current.forEach((it) => {
        if (it.originalUrl) URL.revokeObjectURL(it.originalUrl);
      });
      if (finalPreviewRef.current) URL.revokeObjectURL(finalPreviewRef.current);
      if (customBgRef.current) URL.revokeObjectURL(customBgRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const addFiles = useCallback(
    (incoming) => {
      const list = Array.from(incoming || []);
      if (list.length === 0) return;

      const valid = list.filter((f) => f.type.startsWith('image/'));
      if (valid.length === 0) {
        showToast('Please select valid images (JPG, PNG, WebP).', 'error');
        return;
      }

      const wrapped = valid.map((file) => ({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        name: file.name || `pasted_${Date.now()}.png`,
        originalUrl: URL.createObjectURL(file),
        originalSize: file.size,
        mode: aiMode,
        status: 'queued',
        progress: 0,
        cutoutBlob: null,
        refinedBlob: null,
        errorMsg: '',
      }));

      setItems((prev) => {
        const next = [...prev, ...wrapped];
        if (!activeId && wrapped.length > 0) setActiveId(wrapped[0].id);
        return next;
      });
    },
    [activeId, aiMode, showToast]
  );

  // Ctrl+V paste support
  useEffect(() => {
    const handlePaste = (e) => {
      const clipItems = e.clipboardData?.items;
      if (!clipItems) return;
      const pasted = [];
      for (let i = 0; i < clipItems.length; i += 1) {
        if (clipItems[i].type.startsWith('image/')) {
          const file = clipItems[i].getAsFile();
          if (file) pasted.push(file);
        }
      }
      if (pasted.length > 0) {
        addFiles(pasted);
        showToast('Image pasted from clipboard!');
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [addFiles, showToast]);

  // Automatic sequential AI queue processor
  useEffect(() => {
    const nextQueued = items.find((it) => it.status === 'queued');
    if (!nextQueued || isWorkerRunningRef.current) return;

    isWorkerRunningRef.current = true;
    const targetId = nextQueued.id;
    const runMode = nextQueued.mode || aiMode;

    setItems((prev) =>
      prev.map((it) =>
        it.id === targetId ? { ...it, status: 'processing', progress: 5 } : it
      )
    );

    const onProgress = (pct) => {
      setItems((prev) =>
        prev.map((it) => (it.id === targetId ? { ...it, progress: pct } : it))
      );
    };

    (async () => {
      try {
        let resultBlob;
        if (runMode === 'person') {
          try {
            resultBlob = await runPersonOnlyRemoval(nextQueued.file, onProgress);
          } catch (mpErr) {
            console.warn('MediaPipe fallback to isnet:', mpErr);
            resultBlob = await runObjectRemoval(nextQueued.file, 'isnet', onProgress);
          }
        } else if (runMode === 'fast') {
          resultBlob = await runObjectRemoval(nextQueued.file, 'isnet_fp16', onProgress);
        } else {
          resultBlob = await runObjectRemoval(nextQueued.file, 'isnet', onProgress);
        }

        setItems((prev) =>
          prev.map((it) =>
            it.id === targetId
              ? {
                  ...it,
                  status: 'done',
                  progress: 100,
                  cutoutBlob: resultBlob,
                  refinedBlob: null,
                  errorMsg: '',
                }
              : it
          )
        );
      } catch (err) {
        console.error('Background removal error:', err);
        setItems((prev) =>
          prev.map((it) =>
            it.id === targetId
              ? {
                  ...it,
                  status: 'error',
                  progress: 0,
                  errorMsg: 'Could not remove background. Try PNG or JPG.',
                }
              : it
          )
        );
      } finally {
        isWorkerRunningRef.current = false;
      }
    })();
  }, [items, aiMode]);

  const activeItem = items.find((it) => it.id === activeId) || items[0] || null;
  const activeCutoutBlob = activeItem?.refinedBlob || activeItem?.cutoutBlob || null;

  // Switch AI mode & immediately reprocess active image
  const handleSwitchAiMode = (newMode) => {
    setAiMode(newMode);
    if (!activeItem || isBrushMode) return;
    setItems((prev) =>
      prev.map((it) =>
        it.id === activeItem.id
          ? { ...it, mode: newMode, status: 'queued', progress: 0, refinedBlob: null, errorMsg: '' }
          : it
      )
    );
  };

  // Live composite preview
  useEffect(() => {
    if (!activeItem || activeItem.status !== 'done' || !activeCutoutBlob || isBrushMode) {
      if (!isBrushMode) {
        if (finalPreviewRef.current) {
          URL.revokeObjectURL(finalPreviewRef.current);
          finalPreviewRef.current = '';
        }
        setFinalPreviewUrl('');
        setFinalSizeBytes(0);
      }
      return undefined;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const { blob, width, height } = await renderCompositeBlob(activeCutoutBlob, settings);
        if (cancelled || !blob) return;
        if (finalPreviewRef.current) URL.revokeObjectURL(finalPreviewRef.current);
        const nextUrl = URL.createObjectURL(blob);
        finalPreviewRef.current = nextUrl;
        setFinalPreviewUrl(nextUrl);
        setFinalSizeBytes(blob.size);
        setFinalDims({ width, height });
      } catch (err) {
        console.error('Composite render error:', err);
      }
    }, 120);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [activeItem, activeCutoutBlob, settings, isBrushMode]);

  // Manual Brush Editor initialization
  useEffect(() => {
    if (!isBrushMode || !activeItem || !activeCutoutBlob) return;
    let cancelled = false;

    const cutoutUrl = URL.createObjectURL(activeCutoutBlob);
    const origImg = new window.Image();
    const cutImg = new window.Image();
    origImg.src = activeItem.originalUrl;
    cutImg.src = cutoutUrl;

    Promise.all([
      new Promise((res) => {
        origImg.onload = res;
        origImg.onerror = res;
      }),
      new Promise((res) => {
        cutImg.onload = res;
        cutImg.onerror = res;
      }),
    ]).then(() => {
      URL.revokeObjectURL(cutoutUrl);
      if (cancelled || !brushCanvasRef.current) return;

      const w = cutImg.naturalWidth || origImg.naturalWidth || 800;
      const h = cutImg.naturalHeight || origImg.naturalHeight || 800;

      const origCanvas = document.createElement('canvas');
      origCanvas.width = w;
      origCanvas.height = h;
      const oCtx = origCanvas.getContext('2d');
      if (oCtx) oCtx.drawImage(origImg, 0, 0, w, h);
      origOffscreenRef.current = origCanvas;

      const workCanvas = brushCanvasRef.current;
      workCanvas.width = w;
      workCanvas.height = h;
      const wCtx = workCanvas.getContext('2d', { willReadFrequently: true });
      if (wCtx) {
        wCtx.clearRect(0, 0, w, h);
        wCtx.drawImage(cutImg, 0, 0, w, h);
        if (settings.ghostCleanup > 0) {
          cleanGhostAlpha(wCtx, w, h, settings.ghostCleanup);
        }
        brushUndoRef.current = [wCtx.getImageData(0, 0, w, h)];
        brushRedoRef.current = [];
        setBrushHistoryCount({ undo: 0, redo: 0 });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [isBrushMode, activeItem, activeCutoutBlob, settings.ghostCleanup]);

  const paintBrushAt = (e) => {
    const canvas = brushCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches?.[0]?.clientX ?? e.clientX;
    const clientY = e.touches?.[0]?.clientY ?? e.clientY;
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;
    const radius = (brushSize / 2) * ((scaleX + scaleY) / 2);

    ctx.save();
    if (brushTool === 'erase') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,1)';
      ctx.fill();
    } else if (origOffscreenRef.current) {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(origOffscreenRef.current, 0, 0);
    }
    ctx.restore();
  };

  const handleBrushStart = (e) => {
    e.preventDefault();
    isPaintingRef.current = true;
    paintBrushAt(e);
  };

  const handleBrushMove = (e) => {
    if (!isPaintingRef.current) return;
    e.preventDefault();
    paintBrushAt(e);
  };

  const handleBrushEnd = () => {
    if (!isPaintingRef.current) return;
    isPaintingRef.current = false;
    const canvas = brushCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const snap = ctx.getImageData(0, 0, canvas.width, canvas.height);
    brushUndoRef.current = [...brushUndoRef.current, snap].slice(-16);
    brushRedoRef.current = [];
    setBrushHistoryCount({ undo: brushUndoRef.current.length - 1, redo: 0 });
  };

  const handleBrushUndo = () => {
    if (brushUndoRef.current.length <= 1 || !brushCanvasRef.current) return;
    const current = brushUndoRef.current.pop();
    brushRedoRef.current.push(current);
    const prev = brushUndoRef.current[brushUndoRef.current.length - 1];
    const ctx = brushCanvasRef.current.getContext('2d');
    if (ctx && prev) ctx.putImageData(prev, 0, 0);
    setBrushHistoryCount({
      undo: brushUndoRef.current.length - 1,
      redo: brushRedoRef.current.length,
    });
  };

  const handleBrushRedo = () => {
    if (brushRedoRef.current.length === 0 || !brushCanvasRef.current) return;
    const next = brushRedoRef.current.pop();
    brushUndoRef.current.push(next);
    const ctx = brushCanvasRef.current.getContext('2d');
    if (ctx && next) ctx.putImageData(next, 0, 0);
    setBrushHistoryCount({
      undo: brushUndoRef.current.length - 1,
      redo: brushRedoRef.current.length,
    });
  };

  const saveBrushEdits = async () => {
    if (!brushCanvasRef.current || !activeItem) {
      setIsBrushMode(false);
      return;
    }
    const blob = await canvasToBlob(brushCanvasRef.current, 'image/png', 100);
    if (blob) {
      setItems((prev) =>
        prev.map((it) => (it.id === activeItem.id ? { ...it, refinedBlob: blob } : it))
      );
      showToast('Manual cutout saved!');
    }
    setIsBrushMode(false);
  };

  const resetToAiCutout = () => {
    if (!activeItem) return;
    setItems((prev) =>
      prev.map((it) => (it.id === activeItem.id ? { ...it, refinedBlob: null } : it))
    );
    setIsBrushMode(false);
    showToast('Reset to AI cutout.');
  };

  const handleFileChange = (e) => {
    addFiles(e.target.files);
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
    addFiles(e.dataTransfer?.files);
  };

  const handleCustomBgUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) {
      showToast('Please select a valid background image.', 'error');
      return;
    }
    if (customBgRef.current) URL.revokeObjectURL(customBgRef.current);
    const url = URL.createObjectURL(file);
    customBgRef.current = url;
    updateSettings({ bgType: 'image', customBgUrl: url });
  };

  const removeItem = (id) => {
    setItems((prev) => {
      const target = prev.find((it) => it.id === id);
      if (target?.originalUrl) URL.revokeObjectURL(target.originalUrl);
      const filtered = prev.filter((it) => it.id !== id);
      if (activeId === id) {
        setActiveId(filtered[0]?.id || null);
        setIsBrushMode(false);
      }
      return filtered;
    });
  };

  const retryItem = (id) => {
    setItems((prev) =>
      prev.map((it) =>
        it.id === id ? { ...it, status: 'queued', progress: 0, errorMsg: '' } : it
      )
    );
  };

  const clearAll = () => {
    items.forEach((it) => {
      if (it.originalUrl) URL.revokeObjectURL(it.originalUrl);
    });
    if (finalPreviewRef.current) {
      URL.revokeObjectURL(finalPreviewRef.current);
      finalPreviewRef.current = '';
    }
    setItems([]);
    setActiveId(null);
    setIsBrushMode(false);
    setFinalPreviewUrl('');
    setFinalSizeBytes(0);
  };

  const handleDownloadCurrent = useCallback(() => {
    if (!finalPreviewUrl || !activeItem) return;
    const ext = settings.format === 'png' && Number(settings.targetKb) > 0 ? 'webp' : settings.format;
    const link = document.createElement('a');
    link.href = finalPreviewUrl;
    link.download = `${sanitizeBaseName(activeItem.name)}_nobg.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Image downloaded!');
  }, [finalPreviewUrl, activeItem, settings.format, settings.targetKb, showToast]);

  const handleCopyPng = async () => {
    if (!activeCutoutBlob) return;
    try {
      const { blob } = await renderCompositeBlob(activeCutoutBlob, {
        ...settings,
        format: 'png',
        targetKb: '',
      });
      if (!blob || !navigator.clipboard?.write || typeof window.ClipboardItem === 'undefined') {
        throw new Error('Unsupported');
      }
      await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
      setCopiedPng(true);
      showToast('Copied PNG to clipboard!');
      setTimeout(() => setCopiedPng(false), 2000);
    } catch {
      showToast('Clipboard copy not supported — use Download.', 'error');
    }
  };

  const handleDownloadAllZip = async () => {
    const doneItems = items.filter((it) => it.status === 'done' && (it.refinedBlob || it.cutoutBlob));
    if (doneItems.length === 0 || isZipping) return;

    setIsZipping(true);
    try {
      const { default: JSZip } = await import('jszip');
      const zip = new JSZip();

      for (let i = 0; i < doneItems.length; i += 1) {
        const it = doneItems[i];
        const source = it.refinedBlob || it.cutoutBlob;
        const { blob, ext } = await renderCompositeBlob(source, settings);
        if (blob) {
          zip.file(`${sanitizeBaseName(it.name)}_${i + 1}_nobg.${ext}`, blob);
        }
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(zipBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'MasterPdf_Background_Removed.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      showToast(`Downloaded ${doneItems.length} images as ZIP!`);
    } catch (err) {
      console.error('ZIP error:', err);
      showToast('Failed to create ZIP archive.', 'error');
    } finally {
      setIsZipping(false);
    }
  };

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && finalPreviewUrl) {
        e.preventDefault();
        handleDownloadCurrent();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [finalPreviewUrl, handleDownloadCurrent]);

  const doneCount = items.filter((it) => it.status === 'done').length;

  return (
    <div className="min-h-screen flex flex-col font-sans bg-[#F5F5F7] text-gray-900">
      <Head>
        <title>Remove Background from Image Online Free | MasterPdf</title>
        <meta
          name="description"
          content="Remove image backgrounds automatically inside your browser with Person-Only AI and HD Object Cutout. Refine with Erase/Restore brush, add Passport sizes, sticker outlines, and batch ZIP download."
        />
        <link rel="canonical" href={PAGE_URL} key="canonical" />
      </Head>

      <Navbar />

      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 pt-24 pb-14">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-1.5 bg-red-100 text-[#E5322D] px-3.5 py-1 rounded-full text-xs font-bold mb-3">
            <Sparkles size={14} /> Dual-AI Studio • Person Portrait & HD Object Cutout
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-gray-900 mb-2 tracking-tight">
            Remove Background Studio
          </h1>
          <p className="text-sm sm:text-base text-gray-600 max-w-2xl mx-auto">
            Upload, drop, or press{' '}
            <kbd className="px-1.5 py-0.5 bg-white border rounded text-xs font-bold">Ctrl+V</kbd>{' '}
            — <strong>Person Only</strong> mode removes cars & crowds automatically.
          </p>
        </div>

        {/* AI Subject Mode Switcher */}
        <div className="flex flex-wrap justify-center gap-2 mb-6">
          {[
            { id: 'person', label: 'Person Only (Portrait)', icon: User },
            { id: 'object', label: 'Any Object (HD)', icon: Box },
            { id: 'fast', label: 'Fast Mode', icon: Sparkles },
          ].map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => handleSwitchAiMode(m.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold border transition cursor-pointer ${
                  aiMode === m.id
                    ? 'bg-gray-900 text-white border-gray-900 shadow-sm'
                    : 'bg-white text-gray-700 border-gray-200 hover:border-gray-400'
                }`}
              >
                <Icon size={14} /> {m.label}
              </button>
            );
          })}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleFileChange}
          className="hidden"
        />
        <input
          ref={customBgInputRef}
          type="file"
          accept="image/*"
          onChange={handleCustomBgUpload}
          className="hidden"
        />

        {items.length === 0 ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingOver(true);
            }}
            onDragLeave={() => setIsDraggingOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`max-w-3xl mx-auto bg-white border-2 border-dashed rounded-2xl p-12 sm:p-16 text-center shadow-sm cursor-pointer transition ${
              isDraggingOver
                ? 'border-[#E5322D] bg-red-50/40'
                : 'border-gray-300 hover:border-[#E5322D]'
            }`}
          >
            <UploadCloud size={56} className="text-[#E5322D] mx-auto mb-4" />
            <span className="inline-flex items-center gap-2 bg-[#E5322D] hover:bg-red-700 text-white font-bold text-lg px-9 py-4 rounded-xl shadow-lg transition">
              Select images
            </span>
            <p className="text-sm text-gray-500 mt-4">
              or drop images here / press Ctrl+V • Supports JPG, PNG, WebP (batch allowed)
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT: Preview / Brush Canvas + Batch Queue */}
            <section className="lg:col-span-8 flex flex-col gap-4">
              <div className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-sm font-bold text-gray-900 truncate max-w-[180px] sm:max-w-xs">
                      {activeItem?.name}
                    </span>
                    {activeItem?.status === 'done' && !isBrushMode && (
                      <span className="text-[11px] font-bold bg-green-100 text-green-800 px-2 py-0.5 rounded-full">
                        {finalDims.width}×{finalDims.height} • {formatSize(finalSizeBytes)}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {activeItem?.status === 'done' && !isBrushMode && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setIsBrushMode(true);
                            setActiveTab('refine');
                          }}
                          className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                        >
                          <Brush size={14} /> Erase / Restore
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowCompare((prev) => !prev)}
                          className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg border cursor-pointer ${
                            showCompare
                              ? 'bg-gray-900 text-white border-gray-900'
                              : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                          }`}
                        >
                          <Eye size={14} /> {showCompare ? 'Split View' : 'Clean View'}
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 text-xs font-bold bg-blue-50 text-blue-700 hover:bg-blue-100 px-3 py-1.5 rounded-lg cursor-pointer"
                    >
                      <Plus size={14} /> Add
                    </button>
                    <button
                      type="button"
                      onClick={clearAll}
                      className="inline-flex items-center gap-1 text-xs font-bold text-red-600 hover:bg-red-50 px-2.5 py-1.5 rounded-lg cursor-pointer"
                    >
                      <Trash2 size={14} /> Clear
                    </button>
                  </div>
                </div>

                {isBrushMode && (
                  <div className="mb-3 p-2.5 rounded-xl bg-indigo-50 border border-indigo-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setBrushTool('erase')}
                        className={`px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer ${
                          brushTool === 'erase'
                            ? 'bg-red-600 text-white'
                            : 'bg-white text-gray-700 border'
                        }`}
                      >
                        <Eraser size={14} /> Erase
                      </button>
                      <button
                        type="button"
                        onClick={() => setBrushTool('restore')}
                        className={`px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer ${
                          brushTool === 'restore'
                            ? 'bg-green-600 text-white'
                            : 'bg-white text-gray-700 border'
                        }`}
                      >
                        <Brush size={14} /> Restore
                      </button>
                      <label className="flex items-center gap-1.5 font-bold text-indigo-950 ml-1">
                        Size:
                        <input
                          type="range"
                          min="8"
                          max="120"
                          value={brushSize}
                          onChange={(e) => setBrushSize(Number(e.target.value))}
                          className="w-24 accent-indigo-600"
                        />
                      </label>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleBrushUndo}
                        disabled={brushHistoryCount.undo === 0}
                        className="p-1.5 bg-white border rounded-lg disabled:opacity-40 cursor-pointer"
                      >
                        <Undo2 size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={handleBrushRedo}
                        disabled={brushHistoryCount.redo === 0}
                        className="p-1.5 bg-white border rounded-lg disabled:opacity-40 cursor-pointer"
                      >
                        <Redo2 size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsBrushMode(false)}
                        className="px-3 py-1.5 bg-white border text-gray-700 rounded-lg font-bold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={saveBrushEdits}
                        className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold cursor-pointer"
                      >
                        Done
                      </button>
                    </div>
                  </div>
                )}

                <div
                  className="relative w-full h-[380px] sm:h-[460px] rounded-xl overflow-hidden border border-gray-200 flex items-center justify-center bg-gray-50"
                  style={activeItem?.status === 'done' ? CHECKERBOARD_STYLE : undefined}
                >
                  {activeItem?.status === 'processing' || activeItem?.status === 'queued' ? (
                    <div className="flex flex-col items-center justify-center p-6 text-center bg-white/95 rounded-xl shadow-sm border max-w-xs w-full">
                      <RefreshCw size={38} className="text-[#E5322D] animate-spin mb-3" />
                      <p className="font-bold text-sm text-gray-900">
                        {activeItem.status === 'queued'
                          ? 'Waiting in queue...'
                          : `Removing background... ${activeItem.progress}%`}
                      </p>
                      <div className="w-full bg-gray-200 rounded-full h-2 mt-3">
                        <div
                          className="bg-[#E5322D] h-2 rounded-full transition-all duration-200"
                          style={{ width: `${Math.max(8, activeItem.progress)}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-gray-500 mt-2">
                        Mode: {activeItem.mode === 'person' ? 'Person Only (Portrait)' : activeItem.mode === 'fast' ? 'Fast' : 'Any Object HD'}
                      </p>
                    </div>
                  ) : activeItem?.status === 'error' ? (
                    <div className="text-center p-6">
                      <AlertTriangle size={40} className="text-red-500 mx-auto mb-2" />
                      <p className="text-sm font-bold text-gray-800 mb-3">
                        {activeItem.errorMsg}
                      </p>
                      <button
                        type="button"
                        onClick={() => retryItem(activeItem.id)}
                        className="bg-[#E5322D] text-white text-xs font-bold px-4 py-2 rounded-lg cursor-pointer"
                      >
                        Retry
                      </button>
                    </div>
                  ) : isBrushMode ? (
                    <canvas
                      ref={brushCanvasRef}
                      onMouseDown={handleBrushStart}
                      onMouseMove={handleBrushMove}
                      onMouseUp={handleBrushEnd}
                      onMouseLeave={handleBrushEnd}
                      onTouchStart={handleBrushStart}
                      onTouchMove={handleBrushMove}
                      onTouchEnd={handleBrushEnd}
                      className="max-w-full max-h-full object-contain touch-none cursor-crosshair"
                    />
                  ) : finalPreviewUrl ? (
                    showCompare ? (
                      <div className="relative w-full h-full select-none touch-none">
                        <img
                          src={finalPreviewUrl}
                          alt="Background removed"
                          className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                          draggable="false"
                        />
                        <div
                          className="absolute inset-0 overflow-hidden pointer-events-none"
                          style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                        >
                          <div className="absolute inset-0 bg-white" />
                          <img
                            src={activeItem.originalUrl}
                            alt="Original"
                            className="absolute inset-0 w-full h-full object-contain"
                            draggable="false"
                          />
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={sliderPos}
                          onChange={(e) => setSliderPos(Number(e.target.value))}
                          aria-label="Compare before and after"
                          className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-20"
                        />
                        <div
                          className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_8px_rgba(0,0,0,0.5)] z-10 flex items-center justify-center pointer-events-none"
                          style={{ left: `${sliderPos}%` }}
                        >
                          <div className="w-8 h-8 rounded-full bg-white text-gray-800 shadow-md border flex items-center justify-center">
                            <ChevronLeft size={14} className="-mr-1" />
                            <ChevronRight size={14} />
                          </div>
                        </div>
                        <span className="absolute bottom-3 left-3 bg-black/65 text-white text-[10px] font-bold px-2 py-0.5 rounded">
                          Before
                        </span>
                        <span className="absolute bottom-3 right-3 bg-black/65 text-white text-[10px] font-bold px-2 py-0.5 rounded">
                          After
                        </span>
                      </div>
                    ) : (
                      <img
                        src={finalPreviewUrl}
                        alt="Background removed"
                        className="w-full h-full object-contain"
                      />
                    )
                  ) : null}
                </div>

                {items.length > 1 && (
                  <div className="mt-4 pt-3 border-t border-gray-100 flex gap-2.5 overflow-x-auto pb-1">
                    {items.map((it) => (
                      <div
                        key={it.id}
                        onClick={() => {
                          setIsBrushMode(false);
                          setActiveId(it.id);
                        }}
                        className={`relative shrink-0 w-20 h-20 rounded-xl border-2 overflow-hidden cursor-pointer bg-gray-100 ${
                          activeItem?.id === it.id
                            ? 'border-[#E5322D] ring-2 ring-red-200'
                            : 'border-gray-200 hover:border-gray-400'
                        }`}
                      >
                        <img
                          src={it.originalUrl}
                          alt={it.name}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeItem(it.id);
                          }}
                          aria-label={`Remove ${it.name}`}
                          className="absolute top-1 right-1 bg-black/65 text-white rounded-full p-0.5 hover:bg-red-600 cursor-pointer"
                        >
                          <X size={11} />
                        </button>
                        <span
                          className={`absolute bottom-1 left-1 right-1 text-center text-[9px] font-bold rounded px-1 py-0.5 ${
                            it.status === 'done'
                              ? 'bg-green-600 text-white'
                              : it.status === 'error'
                              ? 'bg-red-600 text-white'
                              : 'bg-black/70 text-white'
                          }`}
                        >
                          {it.status === 'done'
                            ? 'Done'
                            : it.status === 'error'
                            ? 'Failed'
                            : `${it.progress}%`}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* RIGHT: 4-Tab Pro Studio Sidebar */}
            <aside className="lg:col-span-4 bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
              <div className="grid grid-cols-4 border-b border-gray-200 bg-gray-50 text-[11px] font-bold">
                {[
                  { id: 'background', label: 'BG', icon: Palette },
                  { id: 'refine', label: 'Refine', icon: Scissors },
                  { id: 'adjust', label: 'Effects', icon: Wand2 },
                  { id: 'export', label: 'Export', icon: Sliders },
                ].map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`py-3 flex flex-col items-center gap-1 border-b-2 transition cursor-pointer ${
                        activeTab === tab.id
                          ? 'border-[#E5322D] text-[#E5322D] bg-white'
                          : 'border-transparent text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      <Icon size={15} />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="p-5 space-y-5">
                {activeTab === 'background' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => updateSettings({ bgType: 'transparent' })}
                        className={`py-2 rounded-lg text-xs font-bold border cursor-pointer ${
                          settings.bgType === 'transparent'
                            ? 'border-[#E5322D] bg-red-50 text-[#E5322D]'
                            : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        Transparent
                      </button>
                      <button
                        type="button"
                        onClick={() => customBgInputRef.current?.click()}
                        className={`py-2 rounded-lg text-xs font-bold border inline-flex items-center justify-center gap-1 cursor-pointer ${
                          settings.bgType === 'image'
                            ? 'border-[#E5322D] bg-red-50 text-[#E5322D]'
                            : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        <ImagePlus size={13} /> Photo
                      </button>
                      <label className="relative py-2 rounded-lg text-xs font-bold border border-gray-200 text-gray-700 hover:bg-gray-50 text-center cursor-pointer">
                        Pick Color
                        <input
                          type="color"
                          value={settings.bgColor}
                          onChange={(e) =>
                            updateSettings({ bgType: 'color', bgColor: e.target.value })
                          }
                          className="absolute inset-0 opacity-0 cursor-pointer"
                        />
                      </label>
                    </div>

                    <div>
                      <p className="text-[11px] font-bold uppercase text-gray-500 mb-2">
                        Solid & Passport Colors
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {QUICK_COLORS.map((c) => (
                          <button
                            key={c.hex}
                            type="button"
                            title={c.label}
                            onClick={() =>
                              updateSettings({ bgType: 'color', bgColor: c.hex })
                            }
                            style={{ backgroundColor: c.hex }}
                            className={`w-7 h-7 rounded-full border cursor-pointer transition ${
                              settings.bgType === 'color' && settings.bgColor === c.hex
                                ? 'ring-2 ring-offset-2 ring-[#E5322D] border-gray-400'
                                : 'border-gray-300 hover:scale-110'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="text-[11px] font-bold uppercase text-gray-500 mb-2">
                        Gradients
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        {PRESET_GRADIENTS.map((g) => (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() =>
                              updateSettings({
                                bgType: 'gradient',
                                gradStart: g.colors[0],
                                gradEnd: g.colors[1],
                              })
                            }
                            style={{
                              background: `linear-gradient(135deg, ${g.colors[0]}, ${g.colors[1]})`,
                            }}
                            className={`h-9 rounded-lg text-[10px] font-bold text-white shadow-sm cursor-pointer ${
                              settings.bgType === 'gradient' &&
                              settings.gradStart === g.colors[0] &&
                              settings.gradEnd === g.colors[1]
                                ? 'ring-2 ring-offset-2 ring-[#E5322D]'
                                : 'hover:opacity-90'
                            }`}
                          >
                            {g.name}
                          </button>
                        ))}
                      </div>

                      {settings.bgType === 'gradient' && (
                        <div className="mt-3 p-3 bg-gray-50 rounded-xl border space-y-2 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold">Custom Gradient</span>
                            <div className="flex gap-2">
                              <input
                                type="color"
                                value={settings.gradStart}
                                onChange={(e) =>
                                  updateSettings({ gradStart: e.target.value })
                                }
                                className="w-7 h-6 border rounded cursor-pointer"
                              />
                              <input
                                type="color"
                                value={settings.gradEnd}
                                onChange={(e) =>
                                  updateSettings({ gradEnd: e.target.value })
                                }
                                className="w-7 h-6 border rounded cursor-pointer"
                              />
                            </div>
                          </div>
                          <div>
                            <div className="flex justify-between text-[11px] font-bold text-gray-600">
                              <span>Angle</span>
                              <span>{settings.gradAngle}°</span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="360"
                              value={settings.gradAngle}
                              onChange={(e) =>
                                updateSettings({ gradAngle: Number(e.target.value) })
                              }
                              className="w-full accent-[#E5322D]"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {settings.bgType === 'image' && settings.customBgUrl && (
                      <div className="p-3 bg-gray-50 rounded-xl border space-y-2.5 text-xs">
                        <div className="flex justify-between items-center">
                          <span className="font-bold">Photo Fit</span>
                          <div className="flex gap-1">
                            {['cover', 'contain'].map((m) => (
                              <button
                                key={m}
                                type="button"
                                onClick={() => updateSettings({ bgFit: m })}
                                className={`px-2 py-1 rounded text-[11px] font-bold capitalize cursor-pointer ${
                                  settings.bgFit === m
                                    ? 'bg-gray-900 text-white'
                                    : 'bg-white border text-gray-700'
                                }`}
                              >
                                {m}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between font-bold text-gray-600">
                            <span>Background Blur</span>
                            <span>{settings.bgBlur}px</span>
                          </div>
                          <input
                            type="range"
                            min="0"
                            max="24"
                            value={settings.bgBlur}
                            onChange={(e) =>
                              updateSettings({ bgBlur: Number(e.target.value) })
                            }
                            className="w-full accent-[#E5322D]"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'refine' && (
                  <div className="space-y-4 text-xs">
                    {/* Ghost / Haze Cleanup Slider */}
                    <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl space-y-2">
                      <div className="flex justify-between font-bold text-amber-950">
                        <span>Ghost / Haze Cleanup</span>
                        <span>{settings.ghostCleanup}</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="220"
                        value={settings.ghostCleanup}
                        onChange={(e) =>
                          updateSettings({ ghostCleanup: Number(e.target.value) })
                        }
                        className="w-full accent-amber-600"
                      />
                      <p className="text-[10px] text-amber-800">
                        Increase to wipe faded shadows or leftover background haze.
                      </p>
                    </div>

                    <div className="p-3.5 bg-indigo-50 border border-indigo-200 rounded-xl space-y-2.5">
                      <p className="font-bold text-indigo-950">Manual Cutout Brush</p>
                      <p className="text-[11px] text-indigo-800">
                        Erase leftover background objects or restore missed hair/edges.
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={activeItem?.status !== 'done'}
                          onClick={() => setIsBrushMode(true)}
                          className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 text-white font-bold py-2 rounded-lg cursor-pointer"
                        >
                          Open Brush Editor
                        </button>
                        {activeItem?.refinedBlob && (
                          <button
                            type="button"
                            onClick={resetToAiCutout}
                            className="px-3 py-2 bg-white border border-indigo-300 text-indigo-800 font-bold rounded-lg cursor-pointer"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <p className="text-[11px] font-bold uppercase text-gray-500">
                        Transform & Smart Crop
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            updateSettings({ rotation: (settings.rotation + 90) % 360 })
                          }
                          className="py-2 border rounded-lg font-bold inline-flex items-center justify-center gap-1 hover:bg-gray-50 cursor-pointer"
                        >
                          <RotateCw size={14} /> Rotate
                        </button>
                        <button
                          type="button"
                          onClick={() => updateSettings({ flipH: !settings.flipH })}
                          className={`py-2 border rounded-lg font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                            settings.flipH
                              ? 'border-[#E5322D] bg-red-50 text-[#E5322D]'
                              : 'hover:bg-gray-50'
                          }`}
                        >
                          <FlipHorizontal2 size={14} /> Flip H
                        </button>
                        <button
                          type="button"
                          onClick={() => updateSettings({ flipV: !settings.flipV })}
                          className={`py-2 border rounded-lg font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                            settings.flipV
                              ? 'border-[#E5322D] bg-red-50 text-[#E5322D]'
                              : 'hover:bg-gray-50'
                          }`}
                        >
                          <FlipVertical2 size={14} /> Flip V
                        </button>
                      </div>

                      <label className="flex items-center justify-between p-2.5 bg-gray-50 border rounded-lg font-bold cursor-pointer">
                        <span className="inline-flex items-center gap-1.5">
                          <Crop size={14} className="text-[#E5322D]" /> Auto-Trim Margins
                        </span>
                        <input
                          type="checkbox"
                          checked={settings.autoTrim}
                          onChange={(e) =>
                            updateSettings({ autoTrim: e.target.checked })
                          }
                          className="accent-[#E5322D] w-4 h-4"
                        />
                      </label>

                      <div>
                        <div className="flex justify-between font-bold text-gray-700 mb-1">
                          <span>Subject Padding</span>
                          <span>{settings.paddingPct}%</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="30"
                          value={settings.paddingPct}
                          onChange={(e) =>
                            updateSettings({ paddingPct: Number(e.target.value) })
                          }
                          className="w-full accent-[#E5322D]"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'adjust' && (
                  <div className="space-y-4 text-xs">
                    <div className="p-3 bg-gray-50 border rounded-xl space-y-2.5">
                      <label className="flex items-center justify-between font-bold text-gray-800 cursor-pointer">
                        <span>Sticker Outline Border</span>
                        <input
                          type="checkbox"
                          checked={settings.outlineEnabled}
                          onChange={(e) =>
                            updateSettings({ outlineEnabled: e.target.checked })
                          }
                          className="accent-[#E5322D] w-4 h-4"
                        />
                      </label>
                      {settings.outlineEnabled && (
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={settings.outlineColor}
                            onChange={(e) =>
                              updateSettings({ outlineColor: e.target.value })
                            }
                            className="w-8 h-7 border rounded cursor-pointer"
                          />
                          <input
                            type="range"
                            min="2"
                            max="40"
                            value={settings.outlineWidth}
                            onChange={(e) =>
                              updateSettings({ outlineWidth: Number(e.target.value) })
                            }
                            className="flex-1 accent-[#E5322D]"
                          />
                          <span className="font-bold w-8 text-right">
                            {settings.outlineWidth}px
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="p-3 bg-gray-50 border rounded-xl space-y-2.5">
                      <label className="flex items-center justify-between font-bold text-gray-800 cursor-pointer">
                        <span>Drop Shadow</span>
                        <input
                          type="checkbox"
                          checked={settings.shadowEnabled}
                          onChange={(e) =>
                            updateSettings({ shadowEnabled: e.target.checked })
                          }
                          className="accent-[#E5322D] w-4 h-4"
                        />
                      </label>
                      {settings.shadowEnabled && (
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={settings.shadowColor}
                            onChange={(e) =>
                              updateSettings({ shadowColor: e.target.value })
                            }
                            className="w-8 h-7 border rounded cursor-pointer"
                          />
                          <input
                            type="range"
                            min="2"
                            max="60"
                            value={settings.shadowBlur}
                            onChange={(e) =>
                              updateSettings({ shadowBlur: Number(e.target.value) })
                            }
                            className="flex-1 accent-[#E5322D]"
                          />
                        </div>
                      )}
                    </div>

                    <label className="flex items-center justify-between p-2.5 bg-gray-50 border rounded-lg font-bold cursor-pointer">
                      <span>Soften / Feather Edges</span>
                      <input
                        type="checkbox"
                        checked={settings.featherEdges}
                        onChange={(e) =>
                          updateSettings({ featherEdges: e.target.checked })
                        }
                        className="accent-[#E5322D] w-4 h-4"
                      />
                    </label>

                    <div className="border-t pt-3 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-gray-700 inline-flex items-center gap-1">
                          <Sun size={13} /> Subject Tone
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateSettings({
                              brightness: 100,
                              contrast: 100,
                              saturation: 100,
                            })
                          }
                          className="text-[11px] text-[#E5322D] font-bold hover:underline cursor-pointer"
                        >
                          Reset
                        </button>
                      </div>
                      {[
                        { key: 'brightness', label: 'Brightness' },
                        { key: 'contrast', label: 'Contrast' },
                        { key: 'saturation', label: 'Saturation' },
                      ].map((adj) => (
                        <div key={adj.key}>
                          <div className="flex justify-between text-[11px] font-semibold text-gray-600">
                            <span>{adj.label}</span>
                            <span>{settings[adj.key]}%</span>
                          </div>
                          <input
                            type="range"
                            min="50"
                            max="150"
                            value={settings[adj.key]}
                            onChange={(e) =>
                              updateSettings({ [adj.key]: Number(e.target.value) })
                            }
                            className="w-full accent-[#E5322D]"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === 'export' && (
                  <div className="space-y-4 text-xs">
                    <div>
                      <p className="text-[11px] font-bold uppercase text-gray-500 mb-2">
                        Canvas Size Preset
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        {SIZE_PRESETS.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() =>
                              updateSettings({
                                sizePreset: p.id,
                                resizeWidth: p.w,
                                resizeHeight: p.h,
                              })
                            }
                            className={`py-2 px-2 rounded-lg font-bold border text-[11px] cursor-pointer ${
                              settings.sizePreset === p.id
                                ? 'border-[#E5322D] bg-red-50 text-[#E5322D]'
                                : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                            }`}
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-gray-700 mb-1">
                        Custom Size (px)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          min="1"
                          placeholder="Width"
                          value={settings.resizeWidth}
                          onChange={(e) =>
                            updateSettings({
                              sizePreset: 'custom',
                              resizeWidth: e.target.value,
                            })
                          }
                          className="w-1/2 p-2 border rounded-lg"
                        />
                        <input
                          type="number"
                          min="1"
                          placeholder="Height"
                          value={settings.resizeHeight}
                          onChange={(e) =>
                            updateSettings({
                              sizePreset: 'custom',
                              resizeHeight: e.target.value,
                            })
                          }
                          className="w-1/2 p-2 border rounded-lg"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-gray-700 mb-1.5">
                        File Format
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { id: 'png', label: 'PNG' },
                          { id: 'webp', label: 'WebP' },
                          { id: 'jpeg', label: 'JPG' },
                        ].map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => updateSettings({ format: f.id })}
                            className={`py-2 rounded-lg font-bold border cursor-pointer ${
                              settings.format === f.id
                                ? 'bg-gray-900 text-white border-gray-900'
                                : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="p-3 bg-indigo-50 border border-indigo-100 rounded-xl space-y-1.5">
                      <label className="block font-bold text-indigo-950">
                        Exact Target Size in KB (Govt Forms)
                      </label>
                      <input
                        type="number"
                        min="5"
                        placeholder="e.g., 20, 50, 100"
                        value={settings.targetKb}
                        onChange={(e) => updateSettings({ targetKb: e.target.value })}
                        className="w-full p-2 border border-indigo-200 rounded-lg bg-white font-bold"
                      />
                    </div>

                    {!settings.targetKb && settings.format !== 'png' && (
                      <div>
                        <div className="flex justify-between font-bold text-gray-700 mb-1">
                          <span>Quality</span>
                          <span>{settings.quality}%</span>
                        </div>
                        <input
                          type="range"
                          min="10"
                          max="100"
                          value={settings.quality}
                          onChange={(e) =>
                            updateSettings({ quality: Number(e.target.value) })
                          }
                          className="w-full accent-[#E5322D]"
                        />
                      </div>
                    )}
                  </div>
                )}

                <div className="border-t border-gray-100 pt-4 space-y-2.5">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadCurrent}
                      disabled={!finalPreviewUrl || isBrushMode}
                      className="flex-1 bg-[#E5322D] hover:bg-red-700 disabled:bg-gray-300 text-white font-bold py-3.5 rounded-xl shadow-md transition inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Download size={18} /> Download
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyPng}
                      disabled={!activeCutoutBlob || isBrushMode}
                      title="Copy transparent PNG to clipboard"
                      className="px-4 bg-gray-100 hover:bg-gray-200 disabled:opacity-40 text-gray-800 font-bold rounded-xl transition inline-flex items-center justify-center cursor-pointer"
                    >
                      {copiedPng ? (
                        <Check size={18} className="text-green-600" />
                      ) : (
                        <Copy size={18} />
                      )}
                    </button>
                  </div>

                  {doneCount > 1 && (
                    <button
                      type="button"
                      onClick={handleDownloadAllZip}
                      disabled={isZipping || isBrushMode}
                      className="w-full bg-gray-900 hover:bg-black disabled:bg-gray-400 text-white font-bold py-3 rounded-xl transition inline-flex items-center justify-center gap-2 text-sm cursor-pointer"
                    >
                      {isZipping ? (
                        <>
                          <RefreshCw size={16} className="animate-spin" /> Creating ZIP...
                        </>
                      ) : (
                        <>
                          <Archive size={16} /> Download All ({doneCount}) as ZIP
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </aside>
          </div>
        )}
      </main>

      <Footer />

      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg text-white text-sm font-semibold flex items-center gap-2 ${
            toast.type === 'error' ? 'bg-red-600' : 'bg-green-600'
          }`}
        >
          {toast.type === 'error' ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}

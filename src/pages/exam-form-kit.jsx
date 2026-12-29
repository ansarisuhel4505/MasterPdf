import React, { useState, useRef, useEffect, useCallback } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { PDFDocument } from 'pdf-lib';
import {
  UploadCloud,
  Download,
  CheckCircle2,
  AlertTriangle,
  Stamp,
  FileBadge,
  Image as ImageIcon,
  FileText,
  PenTool,
  Trash2,
  Plus,
  RefreshCw,
  Sparkles,
  Calendar,
  Sliders,
  ShieldCheck,
  HelpCircle,
  BookOpen,
} from 'lucide-react';

const PAGE_URL = 'https://pdftools.suhelansari.tech/exam-form-kit';

const EXAM_PRESETS = [
  { id: 'gate-photo', label: 'GATE Photo', w: 480, h: 640, maxKb: 200, bg: '#FFFFFF', note: '3.5×4.5 cm • Max 200 KB' },
  { id: 'gate-sign', label: 'GATE Signature', w: 560, h: 160, maxKb: 150, bg: '#FFFFFF', note: '7×2 cm • Max 150 KB' },
  { id: 'upsc-photo', label: 'UPSC / SSC Photo', w: 350, h: 450, maxKb: 50, bg: '#FFFFFF', note: '3.5×4.5 cm • 20–50 KB' },
  { id: 'upsc-sign', label: 'UPSC / SSC Sign', w: 300, h: 100, maxKb: 20, bg: '#FFFFFF', note: 'Max 20 KB' },
  { id: 'passport-in', label: 'Indian Passport', w: 413, h: 531, maxKb: 300, bg: '#FFFFFF', note: '35×45 mm @ 300 DPI' },
  { id: 'pan-photo', label: 'PAN Card Photo', w: 213, h: 213, maxKb: 30, bg: '#FFFFFF', note: '2.5×2.5 cm • Max 30 KB' },
  { id: 'pan-sign', label: 'PAN Card Sign', w: 400, h: 200, maxKb: 60, bg: '#FFFFFF', note: 'Max 60 KB' },
  { id: 'neet-photo', label: 'NEET / JEE Photo', w: 350, h: 450, maxKb: 180, bg: '#FFFFFF', note: '10–200 KB JPG' },
  { id: 'custom', label: 'Custom Size', w: 400, h: 500, maxKb: 50, bg: '#FFFFFF', note: 'Set any px & KB' },
];

const FAQ_ITEMS = [
  {
    q: 'How do I resize a photo under 50 KB for UPSC, SSC, or UP Scholarship forms?',
    a: 'Select the "UPSC / SSC Photo" preset in the Photo & Sign Resizer tab, upload your JPG or PNG photo, and MasterPdf automatically crops it to 350×450 px and compresses it below 50 KB without losing face clarity.',
  },
  {
    q: 'How can I add my Name and Date of Photo (DOP) at the bottom of a passport photo?',
    a: 'Enable the "Print Name & Date on Photo" checkbox in Tab 1, enter your full name and the date the photo was taken, and the toolkit automatically adds a clean white strip with bold black text at the bottom—as required by SSC, NEET, and state exam portals.',
  },
  {
    q: 'How do I create a Self-Attested photocopy of my marksheet or ID online?',
    a: 'Open the "Self-Attested Stamp" tab, upload your document image or PDF, draw or type your signature in blue or black ink, keep "Self Attested" and "Include Date" checked, optionally turn on B&W Photocopy Look, and export as JPG or PDF.',
  },
  {
    q: 'How do I combine multiple marksheet photos into a single PDF under 200 KB?',
    a: 'Switch to the "Marksheet to Exact-KB PDF" tab, select all your marksheet or certificate images, choose a target limit (100 KB, 200 KB, 300 KB, or custom), and click Build PDF. Enabling B&W Scan Mode makes text sharper at smaller file sizes.',
  },
  {
    q: 'Are my photos, signatures, and marksheets uploaded to any server?',
    a: 'No. Every tool in the MasterPdf Exam Form Kit runs 100% locally inside your web browser using HTML5 Canvas and pdf-lib. Your personal documents never leave your device.',
  },
];

const STRUCTURED_DATA = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'MasterPdf Indian Govt Form & Exam Toolkit',
    url: PAGE_URL,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any (Web Browser)',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'INR',
    },
    description:
      'Free browser-based toolkit for Indian exam and government portals: resize photos and signatures to exact KB for UPSC, SSC, GATE, NEET, JEE, Passport, and PAN Card, create self-attested copies, and build exact-KB marksheet PDFs.',
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ_ITEMS.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  },
  {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'MasterPdf Home',
        item: 'https://pdftools.suhelansari.tech/',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Govt Form & Exam Toolkit',
        item: PAGE_URL,
      },
    ],
  },
];

function sanitizeBaseName(name = 'document') {
  const withoutExt = String(name).replace(/\.[^/.]+$/, '');
  const cleaned = withoutExt.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9._-]/g, '');
  return cleaned || 'document';
}

function formatKb(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function canvasToJpegBlob(canvas, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/jpeg', quality);
  });
}

async function compressCanvasToTargetKb(canvas, maxKb) {
  const targetBytes = Math.max(5, Number(maxKb) || 50) * 1024;
  let bestBlob = await canvasToJpegBlob(canvas, 0.94);
  if (bestBlob && bestBlob.size <= targetBytes) return bestBlob;

  let low = 0.08;
  let high = 0.92;
  let underTargetBlob = null;

  for (let i = 0; i < 9; i += 1) {
    const mid = (low + high) / 2;
    const blob = await canvasToJpegBlob(canvas, mid);
    if (!blob) break;
    if (blob.size <= targetBytes) {
      underTargetBlob = blob;
      low = mid;
    } else {
      high = mid;
    }
    bestBlob = blob;
  }

  return underTargetBlob || bestBlob;
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image.'));
    img.src = src;
  });
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export default function ExamFormKit() {
  const [activeTab, setActiveTab] = useState('photo'); // 'photo' | 'attest' | 'pdfkb'
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  }, []);

  // ==========================================
  // TAB 1: EXAM PHOTO & SIGNATURE MAKER
  // ==========================================
  const [presetId, setPresetId] = useState('upsc-photo');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoSrcUrl, setPhotoSrcUrl] = useState('');
  const [targetW, setTargetW] = useState(350);
  const [targetH, setTargetH] = useState(450);
  const [maxKb, setMaxKb] = useState(50);
  const [fitMode, setFitMode] = useState('cover'); // 'cover' | 'contain'
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [addNameDate, setAddNameDate] = useState(false);
  const [candidateName, setCandidateName] = useState('');
  const [photoDate, setPhotoDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [photoOutUrl, setPhotoOutUrl] = useState('');
  const [photoOutBlob, setPhotoOutBlob] = useState(null);
  const [isPhotoRendering, setIsPhotoRendering] = useState(false);

  const photoSrcRef = useRef('');
  const photoOutRef = useRef('');

  // ==========================================
  // TAB 2: SELF-ATTESTED STAMP GENERATOR
  // ==========================================
  const [attestFile, setAttestFile] = useState(null);
  const [attestFileType, setAttestFileType] = useState(''); // 'image' | 'pdf'
  const [attestSrcUrl, setAttestSrcUrl] = useState('');
  const [attestPhotocopy, setAttestPhotocopy] = useState(false);
  const [attestIncludeText, setAttestIncludeText] = useState(true);
  const [attestLabel, setAttestLabel] = useState('Self Attested');
  const [attestDate, setAttestDate] = useState(() => new Date().toLocaleDateString('en-IN'));
  const [attestIncludeDate, setAttestIncludeDate] = useState(true);
  const [attestPosition, setAttestPosition] = useState('bottom-right');
  const [attestInkColor, setAttestInkColor] = useState('#1E3A8A');
  const [attestSigMode, setAttestSigMode] = useState('draw'); // 'draw' | 'type'
  const [attestTypedSig, setAttestTypedSig] = useState('');
  const [attestOutUrl, setAttestOutUrl] = useState('');
  const [attestOutBlob, setAttestOutBlob] = useState(null);
  const [isAttesting, setIsAttesting] = useState(false);

  const sigCanvasRef = useRef(null);
  const isDrawingRef = useRef(false);
  const hasDrawnSigRef = useRef(false);
  const attestSrcRef = useRef('');
  const attestOutRef = useRef('');

  // ==========================================
  // TAB 3: MARKSHEET / DOCS TO EXACT-KB PDF
  // ==========================================
  const [docImages, setDocImages] = useState([]);
  const [pdfTargetKb, setPdfTargetKb] = useState(200);
  const [pdfGrayscale, setPdfGrayscale] = useState(false);
  const [isBuildingPdf, setIsBuildingPdf] = useState(false);
  const [builtPdfBlob, setBuiltPdfBlob] = useState(null);

  const docImagesRef = useRef([]);

  useEffect(() => {
    docImagesRef.current = docImages;
  }, [docImages]);

  useEffect(() => {
    return () => {
      if (photoSrcRef.current) URL.revokeObjectURL(photoSrcRef.current);
      if (photoOutRef.current) URL.revokeObjectURL(photoOutRef.current);
      if (attestSrcRef.current) URL.revokeObjectURL(attestSrcRef.current);
      if (attestOutRef.current) URL.revokeObjectURL(attestOutRef.current);
      docImagesRef.current.forEach((d) => URL.revokeObjectURL(d.url));
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const selectPreset = (p) => {
    setPresetId(p.id);
    setTargetW(p.w);
    setTargetH(p.h);
    setMaxKb(p.maxKb);
    setBgColor(p.bg);
    if (p.id.includes('sign')) {
      setFitMode('contain');
      setAddNameDate(false);
    } else {
      setFitMode('cover');
    }
  };

  useEffect(() => {
    if (!photoSrcUrl || !targetW || !targetH) return undefined;
    let cancelled = false;
    setIsPhotoRendering(true);

    const timer = setTimeout(async () => {
      try {
        const img = await loadImageElement(photoSrcUrl);
        const w = Math.max(50, Math.min(2400, Number(targetW) || 350));
        const h = Math.max(50, Math.min(2400, Number(targetH) || 450));
        const stripH = addNameDate ? Math.max(36, Math.round(h * 0.16)) : 0;
        const imgAreaH = h - stripH;

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.fillStyle = bgColor || '#FFFFFF';
        ctx.fillRect(0, 0, w, h);

        const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
        const boxRatio = w / Math.max(1, imgAreaH);
        let dw, dh, ox, oy;
        if ((fitMode === 'cover' && boxRatio > imgRatio) || (fitMode === 'contain' && boxRatio < imgRatio)) {
          dw = w;
          dh = w / imgRatio;
          ox = 0;
          oy = (imgAreaH - dh) / 2;
        } else {
          dh = imgAreaH;
          dw = imgAreaH * imgRatio;
          ox = (w - dw) / 2;
          oy = 0;
        }
        ctx.drawImage(img, ox, oy, dw, dh);

        if (addNameDate && stripH > 0) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, imgAreaH, w, stripH);
          ctx.strokeStyle = '#111827';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, imgAreaH);
          ctx.lineTo(w, imgAreaH);
          ctx.stroke();

          ctx.fillStyle = '#000000';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const nameFontSize = Math.max(10, Math.min(20, Math.round(stripH * 0.34)));
          const dateFontSize = Math.max(9, Math.min(16, Math.round(stripH * 0.28)));
          const cleanName = (candidateName || 'YOUR NAME').toUpperCase();
          ctx.font = `bold ${nameFontSize}px Arial, sans-serif`;
          ctx.fillText(cleanName, w / 2, imgAreaH + stripH * 0.34, w - 12);

          const formattedDate = photoDate
            ? photoDate.split('-').reverse().join('-')
            : '';
          ctx.font = `600 ${dateFontSize}px Arial, sans-serif`;
          ctx.fillText(`DOP: ${formattedDate}`, w / 2, imgAreaH + stripH * 0.74, w - 12);
        }

        const blob = await compressCanvasToTargetKb(canvas, maxKb);
        if (cancelled || !blob) return;

        if (photoOutRef.current) URL.revokeObjectURL(photoOutRef.current);
        const outUrl = URL.createObjectURL(blob);
        photoOutRef.current = outUrl;
        setPhotoOutUrl(outUrl);
        setPhotoOutBlob(blob);
      } catch (err) {
        console.error('Exam photo render error:', err);
      } finally {
        if (!cancelled) setIsPhotoRendering(false);
      }
    }, 150);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [photoSrcUrl, targetW, targetH, maxKb, fitMode, bgColor, addNameDate, candidateName, photoDate]);

  const handlePhotoUpload = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f || !f.type.startsWith('image/')) {
      showToast('Please select a valid image (JPG, PNG, WebP).', 'error');
      return;
    }
    if (photoSrcRef.current) URL.revokeObjectURL(photoSrcRef.current);
    const url = URL.createObjectURL(f);
    photoSrcRef.current = url;
    setPhotoFile(f);
    setPhotoSrcUrl(url);
  };

  // ==========================================
  // TAB 2: SIGNATURE PAD & SELF-ATTEST ENGINE
  // ==========================================
  const getPadPoint = (e, canvas) => {
    const rect = canvas.getBoundingClientRect();
    const cx = e.touches?.[0]?.clientX ?? e.clientX;
    const cy = e.touches?.[0]?.clientY ?? e.clientY;
    return {
      x: ((cx - rect.left) * canvas.width) / Math.max(1, rect.width),
      y: ((cy - rect.top) * canvas.height) / Math.max(1, rect.height),
    };
  };

  const startSigDraw = (e) => {
    e.preventDefault();
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const pt = getPadPoint(e, canvas);
    ctx.strokeStyle = attestInkColor;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    isDrawingRef.current = true;
    hasDrawnSigRef.current = true;
  };

  const moveSigDraw = (e) => {
    if (!isDrawingRef.current || !sigCanvasRef.current) return;
    e.preventDefault();
    const ctx = sigCanvasRef.current.getContext('2d');
    const pt = getPadPoint(e, sigCanvasRef.current);
    ctx.strokeStyle = attestInkColor;
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const endSigDraw = () => {
    isDrawingRef.current = false;
  };

  const clearSigPad = () => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    hasDrawnSigRef.current = false;
  };

  const handleAttestFileUpload = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const isPdf = f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf');
    const isImg = f.type.startsWith('image/');
    if (!isPdf && !isImg) {
      showToast('Upload a JPG, PNG, WebP image or PDF document.', 'error');
      return;
    }
    if (attestSrcRef.current) URL.revokeObjectURL(attestSrcRef.current);
    if (attestOutRef.current) {
      URL.revokeObjectURL(attestOutRef.current);
      attestOutRef.current = '';
    }
    const url = URL.createObjectURL(f);
    attestSrcRef.current = url;
    setAttestFile(f);
    setAttestFileType(isPdf ? 'pdf' : 'image');
    setAttestSrcUrl(url);
    setAttestOutUrl('');
    setAttestOutBlob(null);
  };

  const buildStampCanvas = () => {
    const stamp = document.createElement('canvas');
    stamp.width = 420;
    stamp.height = 170;
    const ctx = stamp.getContext('2d');
    ctx.clearRect(0, 0, stamp.width, stamp.height);
    ctx.fillStyle = attestInkColor;
    ctx.textAlign = 'center';

    let curY = 26;
    if (attestIncludeText && attestLabel.trim()) {
      ctx.font = 'bold 24px Georgia, serif';
      ctx.fillText(attestLabel.trim(), stamp.width / 2, curY);
      curY += 16;
    }

    if (attestSigMode === 'draw' && sigCanvasRef.current && hasDrawnSigRef.current) {
      ctx.drawImage(sigCanvasRef.current, 50, curY, 320, 82);
      curY += 96;
    } else if (attestSigMode === 'type' && attestTypedSig.trim()) {
      ctx.font = 'italic 38px "Brush Script MT", "Segoe Script", cursive';
      ctx.fillText(attestTypedSig.trim(), stamp.width / 2, curY + 52);
      curY += 86;
    }

    if (attestIncludeDate && attestDate.trim()) {
      ctx.font = '600 18px monospace';
      ctx.fillText(`Date: ${attestDate.trim()}`, stamp.width / 2, Math.min(160, curY + 12));
    }
    return stamp;
  };

  const generateSelfAttested = async (exportAs = 'auto') => {
    if (!attestFile) {
      showToast('Please upload an ID/document first.', 'error');
      return;
    }
    if (attestSigMode === 'draw' && !hasDrawnSigRef.current && !attestIncludeText) {
      showToast('Draw your signature or enable "Self Attested" text.', 'error');
      return;
    }
    if (attestSigMode === 'type' && !attestTypedSig.trim() && !attestIncludeText) {
      showToast('Type your signature or enable "Self Attested" text.', 'error');
      return;
    }

    setIsAttesting(true);
    try {
      const stampCanvas = buildStampCanvas();

      if (attestFileType === 'image') {
        const img = await loadImageElement(attestSrcUrl);
        const w = img.naturalWidth || 1000;
        const h = img.naturalHeight || 1400;

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');

        if (attestPhotocopy) {
          ctx.filter = 'grayscale(100%) contrast(135%) brightness(108%)';
        }
        ctx.drawImage(img, 0, 0, w, h);
        ctx.filter = 'none';

        const sw = Math.min(w * 0.42, 420);
        const sh = (sw / stampCanvas.width) * stampCanvas.height;
        const pad = Math.round(Math.min(w, h) * 0.04);
        let sx = w - sw - pad;
        if (attestPosition === 'bottom-left') sx = pad;
        else if (attestPosition === 'bottom-center') sx = (w - sw) / 2;
        const sy = h - sh - pad;

        ctx.drawImage(stampCanvas, sx, sy, sw, sh);

        if (exportAs === 'pdf') {
          const jpgBlob = await canvasToJpegBlob(canvas, 0.9);
          const jpgBytes = await jpgBlob.arrayBuffer();
          const pdfDoc = await PDFDocument.create();
          const jpg = await pdfDoc.embedJpg(jpgBytes);
          const isLand = w > h;
          const pageW = isLand ? 841.89 : 595.28;
          const pageH = isLand ? 595.28 : 841.89;
          const page = pdfDoc.addPage([pageW, pageH]);
          const scale = Math.min((pageW - 36) / w, (pageH - 36) / h);
          const dw = w * scale;
          const dh = h * scale;
          page.drawImage(jpg, { x: (pageW - dw) / 2, y: (pageH - dh) / 2, width: dw, height: dh });
          const pdfBytes = await pdfDoc.save();
          const outBlob = new Blob([pdfBytes], { type: 'application/pdf' });
          triggerDownload(outBlob, `SelfAttested_${sanitizeBaseName(attestFile.name)}.pdf`);
          showToast('Self-attested PDF downloaded!');
        } else {
          const jpgBlob = await canvasToJpegBlob(canvas, 0.92);
          if (attestOutRef.current) URL.revokeObjectURL(attestOutRef.current);
          const url = URL.createObjectURL(jpgBlob);
          attestOutRef.current = url;
          setAttestOutUrl(url);
          setAttestOutBlob(jpgBlob);
          showToast('Self-attested preview ready!');
        }
      } else {
        const stampPngUrl = stampCanvas.toDataURL('image/png');
        const stampBytes = await fetch(stampPngUrl).then((r) => r.arrayBuffer());
        const pdfBytes = await attestFile.arrayBuffer();
        const pdfDoc = await PDFDocument.load(pdfBytes);
        const pngImg = await pdfDoc.embedPng(stampBytes);

        const pages = pdfDoc.getPages();
        pages.forEach((page) => {
          const { width } = page.getSize();
          const sw = Math.min(width * 0.36, 190);
          const sh = (sw / stampCanvas.width) * stampCanvas.height;
          const pad = 28;
          let sx = width - sw - pad;
          if (attestPosition === 'bottom-left') sx = pad;
          else if (attestPosition === 'bottom-center') sx = (width - sw) / 2;
          page.drawImage(pngImg, { x: sx, y: pad, width: sw, height: sh });
        });

        const finalBytes = await pdfDoc.save();
        const outBlob = new Blob([finalBytes], { type: 'application/pdf' });
        setAttestOutBlob(outBlob);
        triggerDownload(outBlob, `SelfAttested_${sanitizeBaseName(attestFile.name)}.pdf`);
        showToast('Self-attested PDF downloaded!');
      }
    } catch (err) {
      console.error('Self-attest error:', err);
      showToast(err?.message || 'Could not apply self-attestation.', 'error');
    } finally {
      setIsAttesting(false);
    }
  };

  // ==========================================
  // TAB 3: IMAGES TO EXACT TARGET-KB A4 PDF
  // ==========================================
  const handleDocImagesAdd = (e) => {
    const incoming = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
    e.target.value = '';
    if (incoming.length === 0) {
      showToast('Please select JPG, PNG, or WebP document photos.', 'error');
      return;
    }
    const wrapped = incoming.map((file) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      name: file.name,
      url: URL.createObjectURL(file),
    }));
    setDocImages((prev) => [...prev, ...wrapped]);
    setBuiltPdfBlob(null);
  };

  const removeDocImage = (id) => {
    setDocImages((prev) => {
      const target = prev.find((d) => d.id === id);
      if (target?.url) URL.revokeObjectURL(target.url);
      return prev.filter((d) => d.id !== id);
    });
    setBuiltPdfBlob(null);
  };

  const buildTargetKbPdf = async () => {
    if (docImages.length === 0 || isBuildingPdf) return;
    setIsBuildingPdf(true);
    setBuiltPdfBlob(null);

    try {
      const targetBytes = Math.max(25, Number(pdfTargetKb) || 200) * 1024;
      const loadedImgs = await Promise.all(docImages.map((d) => loadImageElement(d.url)));

      const buildAttempt = async (maxDim, jpegQ) => {
        const pdfDoc = await PDFDocument.create();
        for (const img of loadedImgs) {
          const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
          const cw = Math.max(200, Math.round(img.naturalWidth * scale));
          const ch = Math.max(200, Math.round(img.naturalHeight * scale));
          const canvas = document.createElement('canvas');
          canvas.width = cw;
          canvas.height = ch;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, cw, ch);
          if (pdfGrayscale) ctx.filter = 'grayscale(100%) contrast(120%)';
          ctx.drawImage(img, 0, 0, cw, ch);
          ctx.filter = 'none';

          const jpgBlob = await canvasToJpegBlob(canvas, jpegQ);
          const jpgBytes = await jpgBlob.arrayBuffer();
          const embedded = await pdfDoc.embedJpg(jpgBytes);

          const isLand = cw > ch;
          const pageW = isLand ? 841.89 : 595.28;
          const pageH = isLand ? 595.28 : 841.89;
          const page = pdfDoc.addPage([pageW, pageH]);
          const fit = Math.min((pageW - 24) / cw, (pageH - 24) / ch);
          const dw = cw * fit;
          const dh = ch * fit;
          page.drawImage(embedded, {
            x: (pageW - dw) / 2,
            y: (pageH - dh) / 2,
            width: dw,
            height: dh,
          });
        }
        const bytes = await pdfDoc.save();
        return new Blob([bytes], { type: 'application/pdf' });
      };

      const dimTiers = [1500, 1200, 950, 720];
      let bestBlob = null;

      for (const dim of dimTiers) {
        const highTry = await buildAttempt(dim, 0.85);
        bestBlob = highTry;
        if (highTry.size <= targetBytes) break;

        let low = 0.12;
        let high = 0.82;
        let under = null;
        for (let i = 0; i < 6; i += 1) {
          const mid = (low + high) / 2;
          const candidate = await buildAttempt(dim, mid);
          if (candidate.size <= targetBytes) {
            under = candidate;
            low = mid;
          } else {
            high = mid;
          }
          bestBlob = candidate;
        }
        if (under) {
          bestBlob = under;
          break;
        }
      }

      if (bestBlob) {
        setBuiltPdfBlob(bestBlob);
        showToast(`PDF created (${formatKb(bestBlob.size)})!`);
      }
    } catch (err) {
      console.error('Target-KB PDF error:', err);
      showToast('Failed to build PDF.', 'error');
    } finally {
      setIsBuildingPdf(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col font-sans bg-[#F5F5F7] text-gray-900">
      <Head>
        <title>Indian Govt Form & Exam Photo, Signature Resizer & Self-Attested PDF | MasterPdf</title>
        <meta
          name="description"
          content="Free 1-click UPSC, SSC, GATE, NEET, JEE, Passport, and PAN Card photo & signature resizer with exact KB compression, Name & Date strip, Self-Attested stamp maker, and target-KB marksheet PDF creator. 100% browser-side privacy."
        />
        <meta
          name="keywords"
          content="UPSC photo resizer 50kb, SSC photo name and date maker, GATE photo signature resizer, self attested PDF maker online, marksheet PDF under 200kb, PAN card photo 213x213, Indian passport photo size online"
        />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href={PAGE_URL} key="canonical" />

        <meta property="og:type" content="website" />
        <meta property="og:url" content={PAGE_URL} />
        <meta
          property="og:title"
          content="Indian Govt Form & Exam Toolkit — Exact-KB Photo, Sign & Self-Attested PDF | MasterPdf"
        />
        <meta
          property="og:description"
          content="Resize photos & signatures for UPSC, SSC, GATE, NEET, Passport & PAN to exact KB, add Name & Date, stamp Self-Attested copies, and create under-200KB marksheet PDFs offline in your browser."
        />
        <meta name="twitter:card" content="summary_large_image" />
        <meta
          name="twitter:title"
          content="Indian Govt Form & Exam Toolkit | MasterPdf"
        />
        <meta
          name="twitter:description"
          content="Exact-KB exam photo/signature resizer, Self-Attested stamp generator, and marksheet PDF builder—100% private in your browser."
        />

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
        />
      </Head>

      <Navbar />

      <main className="flex-grow max-w-6xl w-full mx-auto px-4 sm:px-6 pt-24 pb-16">
        <div className="text-center mb-7">
          <div className="inline-flex items-center gap-1.5 bg-red-100 text-[#E5322D] px-3.5 py-1 rounded-full text-xs font-bold mb-3">
            <Sparkles size={14} /> 100% Local • Made for Indian Exam & Govt Portals
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-gray-900 mb-2 tracking-tight">
            Govt Form & Exam Toolkit
          </h1>
          <p className="text-sm sm:text-base text-gray-600 max-w-2xl mx-auto">
            Prepare exact-KB photos, signatures, self-attested copies, and marksheet PDFs for GATE, UPSC, SSC, NEET, Passport & PAN — completely offline in your browser.
          </p>
        </div>

        {/* Mode Tabs */}
        <div className="flex flex-wrap justify-center gap-2 mb-7">
          {[
            { id: 'photo', label: 'Photo & Sign Resizer', icon: ImageIcon },
            { id: 'attest', label: 'Self-Attested Stamp', icon: Stamp },
            { id: 'pdfkb', label: 'Marksheet to Exact-KB PDF', icon: FileBadge },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#E5322D] text-white border-[#E5322D] shadow-md'
                    : 'bg-white text-gray-700 border-gray-200 hover:border-gray-400'
                }`}
              >
                <Icon size={16} /> {tab.label}
              </button>
            );
          })}
        </div>

        {/* ==================== TAB 1: EXAM PHOTO & SIGN ==================== */}
        {activeTab === 'photo' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-5">
              <div>
                <h2 className="text-sm font-bold text-gray-900 mb-2.5 flex items-center gap-1.5">
                  <Sliders size={15} className="text-[#E5322D]" /> 1. Select Exam / Portal Preset
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {EXAM_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => selectPreset(p)}
                      className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                        presetId === p.id
                          ? 'border-[#E5322D] bg-red-50 text-[#E5322D]'
                          : 'border-gray-200 hover:border-gray-400 bg-gray-50'
                      }`}
                    >
                      <p className="text-[11px] font-bold leading-tight">{p.label}</p>
                      <p className="text-[9px] opacity-75 mt-0.5">{p.note}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs">
                <div>
                  <label className="block font-bold text-gray-600 mb-1">Width (px)</label>
                  <input
                    type="number"
                    min="50"
                    value={targetW}
                    onChange={(e) => {
                      setPresetId('custom');
                      setTargetW(Number(e.target.value));
                    }}
                    className="w-full p-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-600 mb-1">Height (px)</label>
                  <input
                    type="number"
                    min="50"
                    value={targetH}
                    onChange={(e) => {
                      setPresetId('custom');
                      setTargetH(Number(e.target.value));
                    }}
                    className="w-full p-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-600 mb-1">Max KB</label>
                  <input
                    type="number"
                    min="5"
                    value={maxKb}
                    onChange={(e) => setMaxKb(Number(e.target.value))}
                    className="w-full p-2 border rounded-lg font-bold text-[#E5322D]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 text-xs">
                <div className="flex gap-1.5">
                  {['cover', 'contain'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setFitMode(m)}
                      className={`px-3 py-1.5 rounded-lg font-bold capitalize border cursor-pointer ${
                        fitMode === m
                          ? 'bg-gray-900 text-white border-gray-900'
                          : 'bg-white text-gray-700 border-gray-200'
                      }`}
                    >
                      {m === 'cover' ? 'Fill / Crop' : 'Fit Whole'}
                    </button>
                  ))}
                </div>
                <label className="flex items-center gap-1.5 font-bold text-gray-700">
                  BG:
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    className="w-7 h-7 border rounded cursor-pointer"
                  />
                </label>
              </div>

              <div className="p-3.5 bg-gray-50 border border-gray-200 rounded-xl space-y-2.5 text-xs">
                <label className="flex items-center justify-between font-bold text-gray-800 cursor-pointer">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar size={14} className="text-[#E5322D]" /> Print Name & Date on Photo
                  </span>
                  <input
                    type="checkbox"
                    checked={addNameDate}
                    onChange={(e) => setAddNameDate(e.target.checked)}
                    className="accent-[#E5322D] w-4 h-4"
                  />
                </label>
                {addNameDate && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <input
                      type="text"
                      value={candidateName}
                      onChange={(e) => setCandidateName(e.target.value)}
                      placeholder="Candidate Name"
                      className="p-2 border rounded-lg bg-white"
                    />
                    <input
                      type="date"
                      value={photoDate}
                      onChange={(e) => setPhotoDate(e.target.value)}
                      className="p-2 border rounded-lg bg-white"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7 bg-white border border-gray-200 rounded-2xl p-6 shadow-sm flex flex-col items-center justify-center min-h-[430px]">
              <input
                type="file"
                id="exam-photo-input"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              {!photoSrcUrl ? (
                <label
                  htmlFor="exam-photo-input"
                  className="w-full py-16 border-2 border-dashed border-gray-300 hover:border-[#E5322D] rounded-2xl flex flex-col items-center justify-center cursor-pointer bg-gray-50 transition"
                >
                  <UploadCloud size={46} className="text-[#E5322D] mb-3" />
                  <span className="bg-[#E5322D] text-white font-bold px-7 py-3 rounded-xl shadow">
                    Upload Photo or Signature
                  </span>
                  <span className="text-xs text-gray-500 mt-3">JPG, PNG, WebP • 100% Local</span>
                </label>
              ) : (
                <div className="w-full flex flex-col items-center gap-4">
                  <div className="w-full flex justify-between items-center text-xs">
                    <span className="font-bold text-gray-700 truncate max-w-[220px]">
                      {photoFile?.name}
                    </span>
                    <label
                      htmlFor="exam-photo-input"
                      className="text-blue-600 font-bold hover:underline cursor-pointer"
                    >
                      Change Image
                    </label>
                  </div>

                  <div className="p-4 bg-gray-100 rounded-xl border border-gray-200 flex items-center justify-center min-h-[240px] w-full">
                    {isPhotoRendering ? (
                      <RefreshCw size={28} className="animate-spin text-[#E5322D]" />
                    ) : photoOutUrl ? (
                      <img
                        src={photoOutUrl}
                        alt="Formatted exam output"
                        className="max-h-[280px] object-contain shadow border border-gray-300 bg-white"
                      />
                    ) : null}
                  </div>

                  {photoOutBlob && (
                    <div className="w-full flex flex-wrap items-center justify-between gap-3 bg-green-50 border border-green-200 rounded-xl p-3.5">
                      <div className="text-xs font-bold text-green-900 space-y-0.5">
                        <p className="flex items-center gap-1.5">
                          <CheckCircle2 size={15} className="text-green-600" />
                          Output: {targetW} × {targetH} px • {formatKb(photoOutBlob.size)} (Limit: {maxKb} KB)
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          triggerDownload(
                            photoOutBlob,
                            `${sanitizeBaseName(photoFile?.name)}_${presetId}.jpg`
                          )
                        }
                        className="bg-[#E5322D] hover:bg-red-700 text-white font-bold text-xs px-5 py-2.5 rounded-lg inline-flex items-center gap-1.5 shadow cursor-pointer"
                      >
                        <Download size={15} /> Download JPG
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== TAB 2: SELF-ATTESTED STAMP ==================== */}
        {activeTab === 'attest' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-4 text-xs">
              <h2 className="text-sm font-bold text-gray-900 flex items-center gap-1.5 border-b pb-2.5">
                <PenTool size={15} className="text-[#E5322D]" /> Configure Self-Attestation
              </h2>

              <div className="flex gap-2">
                {['draw', 'type'].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setAttestSigMode(m)}
                    className={`flex-1 py-2 rounded-lg font-bold capitalize border cursor-pointer ${
                      attestSigMode === m
                        ? 'bg-gray-900 text-white border-gray-900'
                        : 'bg-gray-50 text-gray-700 border-gray-200'
                    }`}
                  >
                    {m === 'draw' ? 'Draw Signature' : 'Type Signature'}
                  </button>
                ))}
              </div>

              {attestSigMode === 'draw' ? (
                <div className="space-y-1.5">
                  <div className="border-2 border-dashed border-gray-300 rounded-xl bg-white overflow-hidden">
                    <canvas
                      ref={sigCanvasRef}
                      width={360}
                      height={110}
                      onMouseDown={startSigDraw}
                      onMouseMove={moveSigDraw}
                      onMouseUp={endSigDraw}
                      onMouseLeave={endSigDraw}
                      onTouchStart={startSigDraw}
                      onTouchMove={moveSigDraw}
                      onTouchEnd={endSigDraw}
                      className="w-full h-[110px] touch-none cursor-crosshair"
                    />
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[11px] text-gray-500">Sign with mouse or finger</span>
                    <button
                      type="button"
                      onClick={clearSigPad}
                      className="text-red-600 font-bold hover:underline cursor-pointer"
                    >
                      Clear Pad
                    </button>
                  </div>
                </div>
              ) : (
                <input
                  type="text"
                  value={attestTypedSig}
                  onChange={(e) => setAttestTypedSig(e.target.value)}
                  placeholder="Type your full signature name..."
                  className="w-full p-2.5 border rounded-lg text-sm"
                />
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <label className="flex items-center gap-2 font-bold">
                  <input
                    type="checkbox"
                    checked={attestIncludeText}
                    onChange={(e) => setAttestIncludeText(e.target.checked)}
                    className="accent-[#E5322D]"
                  />
                  “Self Attested”
                </label>
                <label className="flex items-center gap-2 font-bold">
                  <input
                    type="checkbox"
                    checked={attestIncludeDate}
                    onChange={(e) => setAttestIncludeDate(e.target.checked)}
                    className="accent-[#E5322D]"
                  />
                  Include Date
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {attestIncludeText && (
                  <input
                    type="text"
                    value={attestLabel}
                    onChange={(e) => setAttestLabel(e.target.value)}
                    className="p-2 border rounded-lg"
                    placeholder="Self Attested"
                  />
                )}
                {attestIncludeDate && (
                  <input
                    type="text"
                    value={attestDate}
                    onChange={(e) => setAttestDate(e.target.value)}
                    className="p-2 border rounded-lg"
                    placeholder="DD/MM/YYYY"
                  />
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-gray-600 mb-1">Position</label>
                  <select
                    value={attestPosition}
                    onChange={(e) => setAttestPosition(e.target.value)}
                    className="w-full p-2 border rounded-lg bg-white"
                  >
                    <option value="bottom-right">Bottom Right</option>
                    <option value="bottom-center">Bottom Center</option>
                    <option value="bottom-left">Bottom Left</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-gray-600 mb-1">Pen Ink Color</label>
                  <div className="flex gap-2 items-center h-9">
                    {['#1E3A8A', '#000000', '#1D4ED8'].map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setAttestInkColor(c)}
                        style={{ backgroundColor: c }}
                        className={`w-7 h-7 rounded-full border cursor-pointer ${
                          attestInkColor === c ? 'ring-2 ring-offset-2 ring-[#E5322D]' : ''
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {attestFileType === 'image' && (
                <label className="flex items-center justify-between p-2.5 bg-gray-50 border rounded-lg font-bold cursor-pointer">
                  <span>B&W Photocopy Look (High Contrast)</span>
                  <input
                    type="checkbox"
                    checked={attestPhotocopy}
                    onChange={(e) => setAttestPhotocopy(e.target.checked)}
                    className="accent-[#E5322D] w-4 h-4"
                  />
                </label>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  disabled={!attestFile || isAttesting}
                  onClick={() => generateSelfAttested('auto')}
                  className="flex-1 bg-[#E5322D] hover:bg-red-700 disabled:bg-gray-300 text-white font-bold py-3 rounded-xl shadow cursor-pointer"
                >
                  {isAttesting ? 'Applying...' : attestFileType === 'pdf' ? 'Stamp & Download PDF' : 'Generate Preview'}
                </button>
                {attestFileType === 'image' && (
                  <button
                    type="button"
                    disabled={!attestFile || isAttesting}
                    onClick={() => generateSelfAttested('pdf')}
                    className="px-4 bg-gray-900 hover:bg-black disabled:bg-gray-300 text-white font-bold rounded-xl cursor-pointer"
                  >
                    Export PDF
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-7 bg-white border border-gray-200 rounded-2xl p-6 shadow-sm flex flex-col items-center justify-center min-h-[430px]">
              <input
                type="file"
                id="attest-file-input"
                accept=".pdf,application/pdf,image/*"
                onChange={handleAttestFileUpload}
                className="hidden"
              />
              {!attestFile ? (
                <label
                  htmlFor="attest-file-input"
                  className="w-full py-16 border-2 border-dashed border-gray-300 hover:border-[#E5322D] rounded-2xl flex flex-col items-center justify-center cursor-pointer bg-gray-50 transition"
                >
                  <UploadCloud size={46} className="text-[#E5322D] mb-3" />
                  <span className="bg-[#E5322D] text-white font-bold px-7 py-3 rounded-xl shadow">
                    Upload ID / Marksheet (JPG, PNG, PDF)
                  </span>
                  <span className="text-xs text-gray-500 mt-3">Processed 100% locally on your device</span>
                </label>
              ) : (
                <div className="w-full flex flex-col items-center gap-4">
                  <div className="w-full flex justify-between items-center text-xs">
                    <span className="font-bold text-gray-700 truncate max-w-[260px]">
                      {attestFile.name}
                    </span>
                    <label
                      htmlFor="attest-file-input"
                      className="text-blue-600 font-bold hover:underline cursor-pointer"
                    >
                      Change File
                    </label>
                  </div>

                  {attestFileType === 'image' ? (
                    <div className="p-4 bg-gray-100 rounded-xl border w-full flex items-center justify-center min-h-[260px]">
                      <img
                        src={attestOutUrl || attestSrcUrl}
                        alt="Self-attested document preview"
                        className="max-h-[340px] object-contain shadow bg-white"
                      />
                    </div>
                  ) : (
                    <div className="p-10 bg-gray-50 rounded-xl border w-full text-center space-y-2">
                      <FileText size={54} className="text-[#E5322D] mx-auto" />
                      <p className="font-bold text-sm">{attestFile.name}</p>
                      <p className="text-xs text-gray-500">
                        Click “Stamp & Download PDF” to apply your self-attestation on every page.
                      </p>
                    </div>
                  )}

                  {attestOutUrl && attestOutBlob && attestFileType === 'image' && (
                    <button
                      type="button"
                      onClick={() =>
                        triggerDownload(
                          attestOutBlob,
                          `SelfAttested_${sanitizeBaseName(attestFile.name)}.jpg`
                        )
                      }
                      className="bg-green-600 hover:bg-green-700 text-white font-bold text-xs px-6 py-3 rounded-xl inline-flex items-center gap-2 shadow cursor-pointer"
                    >
                      <Download size={16} /> Download Self-Attested JPG ({formatKb(attestOutBlob.size)})
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== TAB 3: MARKSHEET TO EXACT-KB PDF ==================== */}
        {activeTab === 'pdfkb' && (
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm max-w-4xl mx-auto space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Combine Marksheet / Certificate Photos into Exact-KB PDF
                </h2>
                <p className="text-xs text-gray-500">
                  Ideal for Scholarship, AKTU, UPSC, GATE & Govt portals with strict 100 KB – 500 KB PDF limits.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs">
                {[100, 200, 300, 500].map((kb) => (
                  <button
                    key={kb}
                    type="button"
                    onClick={() => setPdfTargetKb(kb)}
                    className={`px-3 py-1.5 rounded-lg font-bold border cursor-pointer ${
                      Number(pdfTargetKb) === kb
                        ? 'bg-[#E5322D] text-white border-[#E5322D]'
                        : 'bg-gray-50 text-gray-700 border-gray-200'
                    }`}
                  >
                    &lt;{kb} KB
                  </button>
                ))}
                <input
                  type="number"
                  min="25"
                  value={pdfTargetKb}
                  onChange={(e) => setPdfTargetKb(Number(e.target.value))}
                  className="w-20 p-1.5 border rounded-lg font-bold text-center"
                  title="Custom target KB"
                />
              </div>
            </div>

            <input
              type="file"
              id="doc-kb-input"
              accept="image/*"
              multiple
              onChange={handleDocImagesAdd}
              className="hidden"
            />

            {docImages.length === 0 ? (
              <label
                htmlFor="doc-kb-input"
                className="block py-14 border-2 border-dashed border-gray-300 hover:border-[#E5322D] rounded-2xl text-center cursor-pointer bg-gray-50 transition"
              >
                <UploadCloud size={44} className="text-[#E5322D] mx-auto mb-3" />
                <span className="bg-[#E5322D] text-white font-bold px-7 py-3 rounded-xl shadow inline-block">
                  Select Document Photos (1 or more)
                </span>
              </label>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="doc-kb-input"
                    className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 text-xs font-bold px-3 py-2 rounded-lg cursor-pointer"
                  >
                    <Plus size={14} /> Add More Pages ({docImages.length})
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-gray-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pdfGrayscale}
                      onChange={(e) => setPdfGrayscale(e.target.checked)}
                      className="accent-[#E5322D]"
                    />
                    B&W Scan Mode (Smaller & Sharper)
                  </label>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {docImages.map((d, idx) => (
                    <div key={d.id} className="relative border rounded-xl p-2 bg-gray-50">
                      <img
                        src={d.url}
                        alt={d.name}
                        className="w-full h-32 object-contain bg-white rounded"
                      />
                      <p className="text-[10px] font-bold truncate mt-1.5">
                        Pg {idx + 1}: {d.name}
                      </p>
                      <button
                        type="button"
                        onClick={() => removeDocImage(d.id)}
                        className="absolute top-1.5 right-1.5 bg-red-600 text-white rounded-full p-1 cursor-pointer"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    disabled={isBuildingPdf}
                    onClick={buildTargetKbPdf}
                    className="flex-1 bg-[#E5322D] hover:bg-red-700 disabled:bg-gray-400 text-white font-bold py-3.5 rounded-xl shadow inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isBuildingPdf ? (
                      <>
                        <RefreshCw size={18} className="animate-spin" /> Optimizing to &lt;{pdfTargetKb} KB...
                      </>
                    ) : (
                      <>
                        <FileBadge size={18} /> Build PDF Under {pdfTargetKb} KB
                      </>
                    )}
                  </button>

                  {builtPdfBlob && (
                    <button
                      type="button"
                      onClick={() =>
                        triggerDownload(builtPdfBlob, `MasterPdf_Under_${pdfTargetKb}KB.pdf`)
                      }
                      className="bg-green-600 hover:bg-green-700 text-white font-bold px-6 py-3.5 rounded-xl shadow inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Download size={18} /> Download ({formatKb(builtPdfBlob.size)})
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="mt-8 text-center">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 bg-white border border-gray-200 px-4 py-2 rounded-full">
            <ShieldCheck size={15} className="text-green-600" />
            100% Private: IDs, marksheets, photos, and signatures never leave your browser.
          </span>
        </div>

        {/* ==================== STATIC SEO CONTENT FOR SEARCH ENGINES ==================== */}
        <article className="mt-14 space-y-10 text-gray-700">
          {/* Section 1: Exam Size Reference Table */}
          <section className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 shadow-sm">
            <h2 className="text-xl sm:text-2xl font-black text-gray-900 mb-3 flex items-center gap-2">
              <BookOpen size={20} className="text-[#E5322D]" />
              Indian Exam & Govt Portal Photo, Signature & PDF Size Guide
            </h2>
            <p className="text-sm leading-relaxed mb-5">
              Indian competitive exam and government portals enforce strict pixel dimensions and file-size ceilings. Uploading an oversized image or wrong aspect ratio causes instant form rejection. Use the MasterPdf presets above or refer to the standard requirements below:
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-gray-50 border-y border-gray-200 text-gray-900">
                    <th className="py-2.5 px-3 font-bold">Exam / Portal</th>
                    <th className="py-2.5 px-3 font-bold">Dimensions (px)</th>
                    <th className="py-2.5 px-3 font-bold">Physical Size</th>
                    <th className="py-2.5 px-3 font-bold">Max File Size</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  <tr>
                    <td className="py-2.5 px-3 font-semibold text-gray-900">GATE Photo</td>
                    <td className="py-2.5 px-3">480 × 640 px</td>
                    <td className="py-2.5 px-3">3.5 × 4.5 cm</td>
                    <td className="py-2.5 px-3">Up to 200 KB (JPG)</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-semibold text-gray-900">GATE Signature</td>
                    <td className="py-2.5 px-3">560 × 160 px</td>
                    <td className="py-2.5 px-3">7 × 2 cm</td>
                    <td className="py-2.5 px-3">Up to 150 KB (JPG)</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-semibold text-gray-900">UPSC / SSC Photo</td>
                    <td className="py-2.5 px-3">350 × 450 px</td>
                    <td className="py-2.5 px-3">3.5 × 4.5 cm</td>
                    <td className="py-2.5 px-3">20 KB – 50 KB (JPG)</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-semibold text-gray-900">UPSC / SSC Signature</td>
                    <td className="py-2.5 px-3">300 × 100 px</td>
                    <td className="py-2.5 px-3">4 × 2 cm</td>
                    <td className="py-2.5 px-3">10 KB – 20 KB (JPG)</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-semibold text-gray-900">Indian Passport Seva</td>
                    <td className="py-2.5 px-3">413 × 531 px</td>
                    <td className="py-2.5 px-3">35 × 45 mm @ 300 DPI</td>
                    <td className="py-2.5 px-3">Up to 300 KB (JPG)</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-semibold text-gray-900">PAN Card (NSDL / UTIITSL)</td>
                    <td className="py-2.5 px-3">213 × 213 px (Photo) / 400 × 200 px (Sign)</td>
                    <td className="py-2.5 px-3">2.5 × 2.5 cm</td>
                    <td className="py-2.5 px-3">30 KB (Photo) / 60 KB (Sign)</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-semibold text-gray-900">NEET / JEE Main Photo</td>
                    <td className="py-2.5 px-3">350 × 450 px</td>
                    <td className="py-2.5 px-3">3.5 × 4.5 cm (with Name & DOP)</td>
                    <td className="py-2.5 px-3">10 KB – 200 KB (JPG)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Section 2: How Each Tool Works */}
          <section className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 shadow-sm">
            <h2 className="text-xl sm:text-2xl font-black text-gray-900 mb-4">
              How to Prepare Exam Application Documents in 3 Simple Steps
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-sm">
              <div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                <h3 className="font-bold text-gray-900 mb-1.5">1. Exact-KB Photo & Signature Resizer</h3>
                <p className="text-xs leading-relaxed text-gray-600">
                  Pick your exam preset (GATE, UPSC, SSC, NEET, Passport, or PAN) or enter custom pixels and KB limits. Our binary-search JPEG optimizer hits your exact KB target while keeping facial features and ink strokes crisp. You can also print your Name and Date of Photo (DOP) directly on the bottom strip.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                <h3 className="font-bold text-gray-900 mb-1.5">2. Self-Attested Document Stamp</h3>
                <p className="text-xs leading-relaxed text-gray-600">
                  Skip printing and scanning just to self-attest a copy. Upload any ID card, caste certificate, or marksheet (JPG, PNG, or PDF), draw your signature with a mouse or touchscreen in realistic blue or black pen ink, toggle the high-contrast B&W photocopy filter, and download a ready-to-upload JPG or PDF.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                <h3 className="font-bold text-gray-900 mb-1.5">3. Marksheet to Under-200KB PDF</h3>
                <p className="text-xs leading-relaxed text-gray-600">
                  Scholarship, university counselling (AKTU, JoSAA, CUET), and recruitment portals often demand a single merged PDF under 100 KB, 200 KB, or 300 KB. Upload your 10th, 12th, and semester marksheet photos, select your KB cap, and generate a clean A4 PDF locally in seconds.
                </p>
              </div>
            </div>
          </section>

          {/* Section 3: FAQs */}
          <section className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 shadow-sm">
            <h2 className="text-xl sm:text-2xl font-black text-gray-900 mb-4 flex items-center gap-2">
              <HelpCircle size={20} className="text-[#E5322D]" />
              Frequently Asked Questions
            </h2>
            <div className="space-y-4">
              {FAQ_ITEMS.map((item) => (
                <div key={item.q} className="border-b border-gray-100 pb-4 last:border-b-0 last:pb-0">
                  <h3 className="text-sm sm:text-base font-bold text-gray-900 mb-1">{item.q}</h3>
                  <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">{item.a}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Section 4: Related MasterPdf Tools (Internal Linking) */}
          <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
            <h2 className="text-base font-bold text-gray-900 mb-3">
              More Free PDF Tools on MasterPdf
            </h2>
            <div className="flex flex-wrap gap-2.5 text-xs font-bold">
              <Link href="/compress-pdf" className="px-3.5 py-2 rounded-lg bg-gray-100 hover:bg-red-50 hover:text-[#E5322D] transition">
                Compress PDF to Exact KB
              </Link>
              <Link href="/merge-pdf" className="px-3.5 py-2 rounded-lg bg-gray-100 hover:bg-red-50 hover:text-[#E5322D] transition">
                Merge PDF Files
              </Link>
              <Link href="/pdf-forms" className="px-3.5 py-2 rounded-lg bg-gray-100 hover:bg-red-50 hover:text-[#E5322D] transition">
                Fill & Sign PDF Forms
              </Link>
              <Link href="/ocr-pdf" className="px-3.5 py-2 rounded-lg bg-gray-100 hover:bg-red-50 hover:text-[#E5322D] transition">
                OCR Scanned PDF to Text
              </Link>
              <Link href="/protect-pdf" className="px-3.5 py-2 rounded-lg bg-gray-100 hover:bg-red-50 hover:text-[#E5322D] transition">
                Password Protect PDF
              </Link>
            </div>
          </section>
        </article>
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

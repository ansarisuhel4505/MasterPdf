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
  PenTool,
  Lock,
  Download,
  User,
  Calendar,
  Type,
  Stamp,
  Plus,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  ShieldCheck,
  Monitor,
  Palette,
  Trash2,
  Edit3,
  Upload,
  AlertTriangle,
  Loader2,
  CheckCircle2,
  RefreshCw,
  FileSignature,
  FileText,
  ZoomIn,
  ZoomOut,
  Shield,
  ArrowRightCircle,
} from 'lucide-react';

// Dynamic imports prevent SSR window/DOMMatrix errors in Next.js Pages Router
const Document = dynamic(
  () => import('react-pdf').then((mod) => mod.Document),
  { ssr: false }
);
const Page = dynamic(
  () => import('react-pdf').then((mod) => mod.Page),
  { ssr: false }
);

const PAGE_URL = 'https://pdftools.suhelansari.tech/sign-pdf';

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

const SIG_COLORS = [
  '#1E3A8A',
  '#000000',
  '#E5322D',
  '#1F2937',
  '#065F46',
  '#7E22CE',
];

const FAQS = [
  {
    q: 'Are my PDF files uploaded to a server when I sign them?',
    a: 'No. Signing runs entirely inside your browser using pdf-lib and react-pdf, so your PDF, signature, and company stamp stay on your device.',
  },
  {
    q: 'Can I type, draw, or upload my signature image?',
    a: 'Yes. You can choose from 21 handwriting styles, draw smoothly with mouse or touch, or upload a PNG/JPG/WebP signature image and transparent company stamp.',
  },
  {
    q: 'Is this a visual e-signature or a CA-issued cryptographic certificate?',
    a: 'MasterPdf adds visual signatures, initials, dates, text, company stamps, and optional timestamped visual reference cards directly onto PDF pages. It does not issue third-party CA/PKI cryptographic certificates.',
  },
  {
    q: 'How can I lock or password protect my PDF after signing?',
    a: 'Download your signed PDF from here, then open the Protect PDF tool to encrypt it with a custom password.',
  },
];

const RELATED_TOOLS = [
  {
    name: 'Edit PDF',
    href: '/edit-pdf',
    desc: 'Add text, highlights, images, shapes, and drawings.',
    icon: Edit3,
    color: 'text-red-500',
  },
  {
    name: 'Protect PDF',
    href: '/protect-pdf',
    desc: 'Encrypt your signed PDF with a strong password.',
    icon: Lock,
    color: 'text-blue-800',
  },
  {
    name: 'Redact PDF',
    href: '/redact-pdf',
    desc: 'Remove sensitive personal text before sharing.',
    icon: Shield,
    color: 'text-gray-800',
  },
  {
    name: 'PDF Forms',
    href: '/pdf-forms',
    desc: 'Fill out interactive PDF forms directly in your browser.',
    icon: FileText,
    color: 'text-purple-600',
  },
  {
    name: 'Watermark',
    href: '/watermark',
    desc: 'Add custom text or image watermarks across all pages.',
    icon: Type,
    color: 'text-pink-600',
  },
  {
    name: 'Compress PDF',
    href: '/compress-pdf',
    desc: 'Reduce PDF file size for faster email sharing.',
    icon: FileSignature,
    color: 'text-green-600',
  },
];

const JSON_LD_SCHEMA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'SoftwareApplication',
      name: 'MasterPdf Online PDF Signer',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Any (Web Browser)',
      url: PAGE_URL,
      description:
        'Free browser-based PDF signing tool. Draw, type, or upload signatures, add initials, dates, text, and company stamps locally without uploading files.',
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

function sanitizeWinAnsiText(text) {
  let replaced = false;
  const safe = (text || '').replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, () => {
    replaced = true;
    return '?';
  });
  return { safe, replaced };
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

function textToImageDataUrl(text, fontStyle, width, height, color, isStamped = false) {
  const safeW = Math.max(40, Math.round(width));
  const safeH = Math.max(24, Math.round(height));
  const canvas = document.createElement('canvas');
  canvas.width = safeW * 2;
  canvas.height = safeH * 2;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);

  if (isStamped) {
    ctx.fillStyle = 'rgba(229, 50, 45, 0.06)';
    ctx.fillRect(0, 0, safeW, safeH);
    ctx.strokeStyle = '#E5322D';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, safeW - 2, safeH - 2);

    ctx.font = '11px monospace';
    ctx.fillStyle = '#1F2937';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    const lines = (text || '').split('\n');
    const stepY = Math.max(15, Math.min(22, (safeH - 24) / Math.max(1, lines.length)));
    lines.forEach((line, i) => {
      ctx.fillText(line, 10, 12 + i * stepY, safeW - 58);
    });

    ctx.fillStyle = '#E5322D';
    ctx.beginPath();
    ctx.arc(safeW - 28, safeH / 2, 16, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 16px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✓', safeW - 28, safeH / 2 + 1);
  } else {
    let fontSize = Math.min(40, Math.max(16, Math.round(safeH * 0.58)));
    ctx.font = `${fontSize}px "${fontStyle}", cursive, sans-serif`;
    const measured = ctx.measureText(text || '').width;
    if (measured > safeW - 16 && measured > 0) {
      fontSize = Math.max(12, Math.floor((fontSize * (safeW - 16)) / measured));
      ctx.font = `${fontSize}px "${fontStyle}", cursive, sans-serif`;
    }
    ctx.fillStyle = color || '#1E3A8A';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(text || '', safeW / 2, safeH / 2);
  }

  return canvas.toDataURL('image/png');
}

function generateStampText(name) {
  const randomRef = Math.random().toString(36).substring(2, 10).toUpperCase();
  return `Signed By: ${name}\nDate: ${new Date().toLocaleString()}\nRef ID: ${randomRef}`;
}

export default function VisualSignPdf() {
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
  const [showFileDropdown, setShowFileDropdown] = useState(false);
  const activeFile = files[activeFileIndex] || null;
  const filesRef = useRef([]);

  const [numPages, setNumPages] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(1.0);
  const [mobileView, setMobileView] = useState('pdf');
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [step, setStep] = useState(1);
  const [errorMsg, setErrorMsg] = useState('');
  const [toast, setToast] = useState(null);

  const [downloadUrl, setDownloadUrl] = useState('');
  const [downloadName, setDownloadName] = useState('');
  const downloadUrlRef = useRef('');

  // Signature / Stamp Modal states
  const [showSignatureModal, setShowSignatureModal] = useState(false);
  const [hTab, setHTab] = useState('Signature');
  const [vTab, setVTab] = useState('Type');
  const [fullName, setFullName] = useState('');
  const [initials, setInitials] = useState('');
  const [sigColor, setSigColor] = useState('#1E3A8A');
  const [selectedStyle, setSelectedStyle] = useState(1);
  const [drawnSignature, setDrawnSignature] = useState(null);
  const [hasDrawnInModal, setHasDrawnInModal] = useState(false);
  const [uploadedSig, setUploadedSig] = useState(null);
  const [uploadedStamp, setUploadedStamp] = useState(null);
  const [sigMode, setSigMode] = useState('simple'); // 'simple' | 'stampCard'
  const [pendingStampAdd, setPendingStampAdd] = useState(false);
  const [fontsLoaded, setFontsLoaded] = useState(false);

  const [elements, setElements] = useState([]);
  const [activeElementId, setActiveElementId] = useState(null);

  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);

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
          pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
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

  // Lazy-load handwriting fonts only when the signature modal opens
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

  // Keep refs updated for safe unmount cleanup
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

  useEffect(() => {
    if (showSignatureModal && vTab === 'Draw' && canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = sigColor;
    }
  }, [showSignatureModal, vTab, sigColor]);

  // --- FILE HANDLING ---
  const addPdfFiles = (fileList) => {
    setErrorMsg('');
    const validFiles = Array.from(fileList || []).filter(
      (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
    );

    if (validFiles.length === 0) {
      const msg = 'Please upload valid PDF documents (.pdf).';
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
      setStep(2);
      setHTab('Signature');
      setShowSignatureModal(true);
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

  const resetAll = () => {
    files.forEach((f) => {
      if (f?.url) URL.revokeObjectURL(f.url);
    });
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    setFiles([]);
    setElements([]);
    setCurrentPage(1);
    setActiveFileIndex(0);
    setActiveElementId(null);
    setNumPages(null);
    setDownloadUrl('');
    setDownloadName('');
    setShowFileDropdown(false);
    setErrorMsg('');
    setStep(1);
  };

  const onDocumentLoadSuccess = ({ numPages: total }) => {
    setNumPages(total);
    setCurrentPage(1);
  };

  // --- DRAWING LOGIC ---
  const startDrawing = (e) => {
    if (!canvasRef.current) return;
    const { x, y } = getCanvasPoint(e, canvasRef.current);
    const ctx = canvasRef.current.getContext('2d');
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = sigColor;
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
    setHasDrawnInModal(true);
  };

  const draw = (e) => {
    if (!isDrawing || !canvasRef.current) return;
    const { x, y } = getCanvasPoint(e, canvasRef.current);
    const ctx = canvasRef.current.getContext('2d');
    ctx.strokeStyle = sigColor;
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => setIsDrawing(false);

  const clearCanvas = () => {
    if (!canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    setHasDrawnInModal(false);
    setDrawnSignature(null);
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
      if (targetType === 'sig') setUploadedSig(dataUrl);
      if (targetType === 'stamp') setUploadedStamp(dataUrl);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const addStampElement = (imgData) => {
    const newEl = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      type: 'stamp',
      fileIndex: activeFileIndex,
      page: currentPage,
      x: 80,
      y: 120,
      width: 140,
      height: 140,
      value: '',
      fontStyle: '',
      isImage: true,
      imgData,
      isStamped: false,
      color: sigColor,
    };
    setElements((prev) => [...prev, newEl]);
    setActiveElementId(newEl.id);
    setMobileView('pdf');
  };

  const applyModalSettings = () => {
    if (
      (hTab === 'Signature' || hTab === 'Initials') &&
      vTab === 'Draw' &&
      canvasRef.current &&
      hasDrawnInModal
    ) {
      setDrawnSignature(canvasRef.current.toDataURL('image/png'));
    }

    if (pendingStampAdd && uploadedStamp) {
      addStampElement(uploadedStamp);
      setPendingStampAdd(false);
    }

    setShowSignatureModal(false);
  };

  const getInitialsFallback = () => {
    if (initials.trim()) return initials.trim();
    if (fullName.trim()) {
      return fullName
        .trim()
        .split(/\s+/)
        .map((part) => part[0])
        .slice(0, 3)
        .join('')
        .toUpperCase();
    }
    return '';
  };

  const addElement = (type) => {
    let value = '';
    let fontStyle = 'Helvetica, Arial, sans-serif';
    let isImage = false;
    let imgData = null;
    let isStamped = false;
    let finalColor = sigColor;
    let width = 200;
    let height = 60;

    if (type === 'signature') {
      if (sigMode === 'simple') {
        if (vTab === 'Draw' && drawnSignature) {
          isImage = true;
          imgData = drawnSignature;
          width = 200;
          height = 95;
        } else if (vTab === 'Upload' && uploadedSig) {
          isImage = true;
          imgData = uploadedSig;
          width = 200;
          height = 95;
        } else if (fullName.trim()) {
          value = fullName.trim();
          fontStyle = SIGNATURE_FONTS[selectedStyle] || SIGNATURE_FONTS[0];
          width = 200;
          height = 60;
        } else {
          setHTab('Signature');
          setShowSignatureModal(true);
          return;
        }
      } else {
        if (!fullName.trim()) {
          setHTab('Signature');
          setShowSignatureModal(true);
          showToast('Please enter your full name for the timestamped stamp.', 'error');
          return;
        }
        value = generateStampText(fullName.trim());
        isStamped = true;
        width = 260;
        height = 88;
      }
    } else if (type === 'initials') {
      const resolvedInitials = getInitialsFallback();
      if (vTab === 'Draw' && drawnSignature) {
        isImage = true;
        imgData = drawnSignature;
        width = 130;
        height = 70;
      } else if (vTab === 'Upload' && uploadedSig) {
        isImage = true;
        imgData = uploadedSig;
        width = 130;
        height = 70;
      } else if (resolvedInitials) {
        value = resolvedInitials;
        fontStyle = SIGNATURE_FONTS[selectedStyle] || SIGNATURE_FONTS[0];
        width = 120;
        height = 50;
      } else {
        setHTab('Initials');
        setShowSignatureModal(true);
        return;
      }
    } else if (type === 'stamp') {
      if (uploadedStamp) {
        addStampElement(uploadedStamp);
        return;
      }
      setPendingStampAdd(true);
      setHTab('Stamp');
      setShowSignatureModal(true);
      return;
    } else if (type === 'name') {
      if (!fullName.trim()) {
        setHTab('Signature');
        setShowSignatureModal(true);
        showToast('Please enter your name first.', 'error');
        return;
      }
      value = fullName.trim();
      finalColor = '#1F2937';
      width = 190;
      height = 36;
    } else if (type === 'date') {
      value = new Date().toLocaleDateString();
      finalColor = '#1F2937';
      width = 140;
      height = 36;
    } else if (type === 'text') {
      value = 'Type text here';
      finalColor = '#1F2937';
      width = 180;
      height = 36;
    }

    const newEl = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      type,
      fileIndex: activeFileIndex,
      page: currentPage,
      x: 60,
      y: 100,
      width,
      height,
      value,
      fontStyle,
      isImage,
      imgData,
      isStamped,
      color: finalColor,
    };
    setElements((prev) => [...prev, newEl]);
    setActiveElementId(newEl.id);
    setMobileView('pdf');
  };

  const updateElement = (id, newProps) => {
    setElements((prev) =>
      prev.map((el) => (el.id === id ? { ...el, ...newProps } : el))
    );
  };

  const deleteElement = (e, id) => {
    e.stopPropagation();
    setElements((prev) => prev.filter((el) => el.id !== id));
    if (activeElementId === id) setActiveElementId(null);
  };

  // --- EXPORT SIGNED PDF ---
  const applySignatureAndDownload = async () => {
    if (!activeFile) return;
    const currentFileElements = elements.filter(
      (el) => el.fileIndex === activeFileIndex
    );
    if (currentFileElements.length === 0) {
      showToast('Please place at least one signature or field on the PDF.', 'error');
      return;
    }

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
          'This PDF appears to be encrypted or damaged. Please unlock it with Unlock PDF first.'
        );
      }

      if (pdfDoc.isEncrypted) {
        throw new Error(
          'Password-protected PDFs cannot be signed directly in the browser. Unlock it first using Unlock PDF.'
        );
      }

      const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
      let hadUnsupportedChars = false;

      for (const el of currentFileElements) {
        if (el.page < 1 || el.page > pdfDoc.getPageCount()) continue;
        const page = pdfDoc.getPages()[el.page - 1];
        const { height: pdfHeight } = page.getSize();

        const actualX = el.x;
        const actualW = el.width;
        const actualH = el.height;
        const actualY = pdfHeight - el.y - actualH;

        if (el.isImage && el.imgData) {
          const pdfImage = await embedImageDataUrl(pdfDoc, el.imgData);
          page.drawImage(pdfImage, {
            x: actualX,
            y: actualY,
            width: actualW,
            height: actualH,
          });
        } else if (el.type === 'signature' || el.type === 'initials') {
          const dataUrl = textToImageDataUrl(
            el.value,
            el.fontStyle,
            actualW,
            actualH,
            el.color,
            el.isStamped
          );
          const pdfImage = await embedImageDataUrl(pdfDoc, dataUrl);
          page.drawImage(pdfImage, {
            x: actualX,
            y: actualY,
            width: actualW,
            height: actualH,
          });
        } else {
          const fontSize = Math.max(10, Math.min(24, Math.round(actualH * 0.42)));
          const { safe, replaced } = sanitizeWinAnsiText(el.value);
          if (replaced) hadUnsupportedChars = true;
          page.drawText(safe, {
            x: actualX + 6,
            y: actualY + (actualH - fontSize) / 2 + fontSize * 0.15,
            size: fontSize,
            font: helveticaFont,
            color: rgb(0.12, 0.16, 0.22),
          });
        }
      }

      if (fullName.trim()) pdfDoc.setAuthor(fullName.trim());
      pdfDoc.setCreator('MasterPdf PDF Signer');
      pdfDoc.setModificationDate(new Date());

      const finalPdfBytes = await pdfDoc.save();
      const blob = new Blob([finalPdfBytes], { type: 'application/pdf' });
      const outUrl = URL.createObjectURL(blob);
      const outName = `Signed_${activeFile.name}`;

      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
      setDownloadUrl(outUrl);
      setDownloadName(outName);

      const link = document.createElement('a');
      link.href = outUrl;
      link.download = outName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      if (hadUnsupportedChars) {
        showToast(
          'Some special/non-Latin text characters were replaced with "?" in standard PDF fonts.',
          'error'
        );
      } else {
        showToast('Signed PDF downloaded!', 'success');
      }

      setStep(4);
    } catch (error) {
      const msg =
        error?.message ||
        'Could not sign this document. Please check that the PDF is not locked or corrupted.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const activeFileElementCount = elements.filter(
    (el) => el.fileIndex === activeFileIndex
  ).length;

  return (
    <div
      className={`min-h-screen flex flex-col font-sans bg-[#F5F5F7] text-gray-900 ${
        step === 2 ? 'overflow-hidden h-screen' : ''
      }`}
    >
      <Head>
        <title>Sign PDF Online Free — Draw, Type or Upload Signature | MasterPdf</title>
        <meta
          name="description"
          content="Sign PDF documents online for free inside your browser with MasterPdf. Type, draw, or upload signatures, add initials, dates, text, and company stamps."
        />
        <meta name="robots" content="index, follow" />
        <meta
          property="og:title"
          content="Sign PDF Online Free — Draw, Type or Upload Signature | MasterPdf"
        />
        <meta
          property="og:description"
          content="Add signatures, initials, dates, and company stamps directly to PDFs inside your browser with zero server uploads."
        />
        <meta property="og:url" content={PAGE_URL} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="MasterPdf" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Sign PDF Online Free | MasterPdf" />
        <meta
          name="twitter:description"
          content="Free browser-based PDF signing tool for typed, drawn, and image signatures plus company stamps."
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
        {/* STEP 1: SSR-FRIENDLY LANDING & UPLOADER */}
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
                <FileSignature size={14} /> Free Browser-Based e-Sign Tool
              </div>
              <h1 className="text-3xl sm:text-5xl font-bold text-gray-900 mb-4 tracking-tight">
                Sign PDF Document Online
              </h1>
              <p className="text-base sm:text-lg text-gray-600 mb-8 max-w-2xl mx-auto leading-relaxed">
                Draw, type, or upload your signature, place initials, dates, custom text, and
                company stamps directly inside your browser—your PDF never leaves your device.
              </p>

              <input
                type="file"
                id="pdf-sign-upload"
                accept=".pdf,application/pdf"
                multiple
                onChange={handleFileChange}
                className="hidden"
              />
              <label
                htmlFor="pdf-sign-upload"
                className="cursor-pointer bg-[#E5322D] hover:bg-red-700 text-white text-lg font-bold py-4 px-10 rounded-xl shadow-lg transition-colors inline-flex items-center justify-center gap-3 w-full sm:w-auto"
              >
                <UploadCloud size={24} /> Select PDF file
              </label>
              <p className="mt-4 text-sm text-gray-500">
                or drag and drop PDF file(s) here • 100% local processing
              </p>

              {errorMsg && (
                <div className="mt-6 max-w-xl mx-auto flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-xl text-left">
                  <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </div>

            {/* SEO Content: How to Sign */}
            <section className="mb-14">
              <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
                How to Sign a PDF Online
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                  <span className="inline-flex w-8 h-8 rounded-full bg-red-100 text-[#E5322D] font-bold text-sm items-center justify-center mb-3">
                    1
                  </span>
                  <h3 className="font-bold text-gray-900 mb-2">Open Your PDF</h3>
                  <p className="text-sm text-gray-600">
                    Select or drag-and-drop one or more unlocked PDF documents. Everything loads
                    locally inside browser memory.
                  </p>
                </div>
                <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                  <span className="inline-flex w-8 h-8 rounded-full bg-red-100 text-[#E5322D] font-bold text-sm items-center justify-center mb-3">
                    2
                  </span>
                  <h3 className="font-bold text-gray-900 mb-2">Create & Place Signature</h3>
                  <p className="text-sm text-gray-600">
                    Type your name in a handwriting style, draw with mouse/touch, or upload a
                    signature or company stamp—then drag and resize it on any page.
                  </p>
                </div>
                <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                  <span className="inline-flex w-8 h-8 rounded-full bg-red-100 text-[#E5322D] font-bold text-sm items-center justify-center mb-3">
                    3
                  </span>
                  <h3 className="font-bold text-gray-900 mb-2">Sign & Download</h3>
                  <p className="text-sm text-gray-600">
                    Click Sign to embed your fields into the document and download it instantly.
                    Optionally follow up with Protect PDF to add a password.
                  </p>
                </div>
              </div>
            </section>

            {/* SEO Content: Honest Privacy & Signature Clarification */}
            <section className="max-w-4xl mx-auto bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 shadow-sm mb-14 flex items-start gap-4">
              <ShieldCheck size={28} className="text-green-600 shrink-0 mt-1" />
              <div>
                <h2 className="text-lg font-bold text-gray-900 mb-1.5">
                  Local Privacy & Signature Type Notice
                </h2>
                <p className="text-sm text-gray-600 leading-relaxed">
                  All signing happens locally in your browser with <strong>pdf-lib</strong>—no
                  documents or signatures are uploaded to a remote server. Signatures created here
                  are visual e-signatures (and optional timestamped reference stamps), not
                  CA-issued PKI cryptographic certificates. To encrypt your signed PDF with a
                  password afterwards, open{' '}
                  <Link
                    href="/protect-pdf"
                    className="text-[#E5322D] font-semibold hover:underline"
                  >
                    Protect PDF
                  </Link>
                  .
                </p>
              </div>
            </section>

            {/* SEO Content: FAQs */}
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

            {/* Internal Links: Related Tools */}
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

        {/* STEP 2: ACTIVE SIGNING WORKSPACE */}
        {step === 2 && activeFile && (
          <div className="w-full h-full flex flex-col bg-white shadow-lg overflow-hidden">
            {/* Top Toolbar */}
            <div className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-3 sm:px-4 shrink-0 w-full z-20 shadow-sm relative">
              <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                <div className="flex items-center gap-1 border border-gray-300 rounded p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    aria-label="Previous page"
                    className="p-1 hover:bg-gray-100 dark:hover:bg-slate-700 rounded text-gray-600 cursor-pointer"
                  >
                    <ChevronUp size={15} />
                  </button>
                  <span className="text-xs font-bold text-gray-800 px-1.5 min-w-[44px] text-center">
                    {currentPage} / {numPages || '-'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.min(numPages || 1, p + 1))}
                    aria-label="Next page"
                    className="p-1 hover:bg-gray-100 dark:hover:bg-slate-700 rounded text-gray-600 cursor-pointer"
                  >
                    <ChevronDown size={15} />
                  </button>
                </div>

                <div className="max-w-[200px] sm:max-w-xs hidden sm:block relative min-w-0">
                  <button
                    type="button"
                    onClick={() => setShowFileDropdown((prev) => !prev)}
                    className="w-full border border-gray-300 rounded px-3 py-1.5 text-xs sm:text-sm font-bold text-gray-700 flex items-center justify-between cursor-pointer hover:bg-gray-50 dark:hover:bg-slate-700"
                  >
                    <span className="truncate">{activeFile.name}</span>
                    <ChevronDown size={15} className="text-gray-500 shrink-0 ml-2" />
                  </button>
                  {showFileDropdown && (
                    <div className="absolute top-full left-0 mt-1 w-full bg-white border border-gray-200 shadow-lg rounded z-50">
                      {files.map((f, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => {
                            setActiveFileIndex(i);
                            setShowFileDropdown(false);
                            setActiveElementId(null);
                            setCurrentPage(1);
                          }}
                          className={`w-full text-left p-2 text-xs sm:text-sm font-bold cursor-pointer hover:bg-red-50 dark:hover:bg-slate-700 hover:text-[#E5322D] truncate ${
                            i === activeFileIndex
                              ? 'text-[#E5322D] bg-red-50/50 dark:bg-slate-800'
                              : 'text-gray-700'
                          }`}
                        >
                          {f.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="hidden sm:flex items-center gap-1 bg-gray-100 rounded p-1">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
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
                    onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
                    aria-label="Zoom in"
                    className="p-1 hover:bg-white rounded text-gray-600 cursor-pointer"
                  >
                    <ZoomIn size={14} />
                  </button>
                </div>

                <label
                  htmlFor="add-more-sign-pdfs"
                  className="hidden sm:inline-flex items-center gap-1 bg-gray-100 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-800 text-xs font-bold px-2.5 py-1.5 rounded-lg cursor-pointer transition"
                  title="Add another PDF"
                >
                  <Plus size={14} /> PDF ({files.length})
                </label>
                <input
                  id="add-more-sign-pdfs"
                  type="file"
                  accept=".pdf,application/pdf"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={resetAll}
                  aria-label="Close document"
                  title="Close document"
                  className="text-gray-400 hover:text-red-500 p-1 cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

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
                className={`w-32 sm:w-40 bg-gray-100 border-r border-gray-300 p-4 flex-col items-center gap-4 overflow-y-auto shrink-0 z-10 ${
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

                {workerReady ? (
                  <Document file={activeFile.url} onLoadSuccess={onDocumentLoadSuccess}>
                    {Array.from({ length: numPages || 0 }, (_, i) => (
                      <div
                        key={i}
                        onClick={() => {
                          setCurrentPage(i + 1);
                          if (mobileView === 'pages') setMobileView('pdf');
                        }}
                        className="flex flex-col items-center mb-4 cursor-pointer group"
                      >
                        <div
                          className={`border-2 p-1 shadow-sm transition-all ${
                            currentPage === i + 1
                              ? 'border-[#E5322D] scale-105 shadow-md'
                              : 'border-transparent group-hover:border-gray-400'
                          }`}
                          style={{ backgroundColor: '#ffffff' }}
                        >
                          <Page
                            pageNumber={i + 1}
                            width={82}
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
                  <p className="text-xs text-gray-500">Loading preview...</p>
                )}
              </div>

              {/* Center PDF Workspace */}
              <div
                className={`flex-grow flex-col relative min-w-0 ${
                  mobileView === 'pdf' ? 'flex' : 'hidden lg:flex'
                }`}
              >
                {/* Floating Page Stepper */}
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-gray-900/85 backdrop-blur-sm text-white px-4 py-2 rounded-full flex items-center gap-4 z-30 shadow-lg">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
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
                    onClick={() => setCurrentPage((p) => Math.min(numPages || 1, p + 1))}
                    aria-label="Next page"
                    className="hover:text-[#E5322D] cursor-pointer"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>

                <div
                  className="flex-grow overflow-auto p-3 sm:p-6 lg:p-8 text-center pb-24 lg:pb-16"
                  onMouseDown={() => setActiveElementId(null)}
                >
                  <div
                    className="relative shadow-2xl select-none overflow-hidden inline-block text-left"
                    style={{ backgroundColor: '#ffffff' }}
                    onMouseDown={(e) => e.stopPropagation()}
                  >
                    {workerReady && (
                      <Document
                        file={activeFile.url}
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
                        />
                      </Document>
                    )}

                    {/* Placed Signature / Field Overlays */}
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
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            setActiveElementId(el.id);
                          }}
                          className={`group absolute z-20 touch-none flex items-center justify-center transition-colors ${
                            activeElementId === el.id
                              ? 'ring-2 ring-blue-500 border border-dashed border-gray-500 bg-white/50'
                              : 'border-2 border-transparent hover:border-gray-400 border-dashed bg-white/30'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={(e) => deleteElement(e, el.id)}
                            aria-label="Remove field"
                            className={`absolute -top-3 -right-3 bg-white border border-gray-300 rounded-full p-1 text-gray-600 hover:text-[#E5322D] transition-opacity z-30 shadow-sm cursor-pointer ${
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
                              alt="Signature element"
                              className="w-full h-full object-contain pointer-events-none"
                            />
                          ) : el.isStamped ? (
                            <div
                              className="border-2 border-[#E5322D] p-2 font-mono leading-tight text-gray-800 w-full h-full relative overflow-hidden flex flex-col justify-center pointer-events-none"
                              style={{
                                backgroundColor: 'rgba(229, 50, 45, 0.06)',
                                fontSize: `${Math.max(8, 11 * zoom)}px`,
                                color: '#1F2937',
                              }}
                            >
                              {el.value.split('\n').map((line, i) => (
                                <div key={i} className="truncate pr-8">
                                  {line}
                                </div>
                              ))}
                              <div
                                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full flex items-center justify-center text-white font-bold"
                                style={{
                                  width: `${28 * zoom}px`,
                                  height: `${28 * zoom}px`,
                                  backgroundColor: '#E5322D',
                                  fontSize: `${14 * zoom}px`,
                                }}
                              >
                                ✓
                              </div>
                            </div>
                          ) : el.type === 'text' ||
                            el.type === 'name' ||
                            el.type === 'date' ? (
                            <input
                              type="text"
                              value={el.value}
                              onChange={(e) =>
                                updateElement(el.id, { value: e.target.value })
                              }
                              className="w-full h-full bg-transparent outline-none text-center font-semibold px-1"
                              style={{
                                fontSize: `${Math.max(10, Math.min(24, el.height * 0.42)) * zoom}px`,
                                color: el.color || '#1F2937',
                              }}
                            />
                          ) : (
                            <div
                              className="w-full h-full flex items-center justify-center text-center overflow-hidden px-1 pointer-events-none"
                              style={{
                                fontFamily: `"${el.fontStyle}", cursive, sans-serif`,
                                fontSize: `${Math.min(40, Math.max(14, el.height * 0.58)) * zoom}px`,
                                color: el.color,
                              }}
                            >
                              {el.value}
                            </div>
                          )}
                        </Rnd>
                      ))}
                  </div>
                </div>
              </div>

              {/* Right Sidebar: Signing Options */}
              <aside
                className={`w-full lg:w-[310px] bg-white flex-col h-full shrink-0 border-l border-gray-200 shadow-[-5px_0_15px_rgba(0,0,0,0.05)] z-20 ${
                  mobileView === 'options' ? 'flex absolute inset-0' : 'hidden lg:flex'
                }`}
              >
                <div className="flex justify-between items-center p-4 border-b border-gray-200 bg-gray-50">
                  <h2 className="text-base font-bold text-gray-800">Signing Options</h2>
                  <button
                    type="button"
                    onClick={() =>
                      mobileView === 'options' ? setMobileView('pdf') : resetAll()
                    }
                    aria-label={mobileView === 'options' ? 'Close options' : 'Close document'}
                    className="text-gray-400 hover:text-[#E5322D] cursor-pointer"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="p-4 overflow-y-auto flex-grow space-y-6">
                  {/* Signature Type Toggle */}
                  <div>
                    <p className="text-xs font-bold text-gray-500 uppercase mb-2.5">
                      Signature Style
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setSigMode('simple')}
                        className={`flex-1 border-2 rounded-lg p-3 flex flex-col items-center justify-center cursor-pointer transition ${
                          sigMode === 'simple'
                            ? 'border-[#E5322D] bg-red-50 dark:bg-slate-800'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <PenTool
                          size={19}
                          className={`mb-1 ${
                            sigMode === 'simple' ? 'text-[#E5322D]' : 'text-gray-500'
                          }`}
                        />
                        <span
                          className={`text-xs font-bold text-center ${
                            sigMode === 'simple' ? 'text-[#E5322D]' : 'text-gray-600'
                          }`}
                        >
                          Visual Signature
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSigMode('stampCard')}
                        className={`flex-1 border-2 rounded-lg p-3 flex flex-col items-center justify-center cursor-pointer transition ${
                          sigMode === 'stampCard'
                            ? 'border-[#E5322D] bg-red-50 dark:bg-slate-800'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <ShieldCheck
                          size={19}
                          className={`mb-1 ${
                            sigMode === 'stampCard' ? 'text-[#E5322D]' : 'text-gray-500'
                          }`}
                        />
                        <span
                          className={`text-xs font-bold text-center leading-tight ${
                            sigMode === 'stampCard' ? 'text-[#E5322D]' : 'text-gray-600'
                          }`}
                        >
                          Timestamp Stamp
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Primary Signature Field */}
                  <div>
                    <p className="text-xs font-bold text-gray-500 uppercase mb-2.5">
                      Primary Signature
                    </p>
                    <div
                      onClick={() => addElement('signature')}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') addElement('signature');
                      }}
                      className="border border-[#E5322D] border-dashed rounded-lg bg-white hover:bg-gray-50 dark:hover:bg-slate-700 cursor-pointer flex items-center justify-between shadow-sm overflow-hidden min-h-[60px]"
                    >
                      <div className="bg-red-100 p-4 self-stretch flex items-center justify-center text-[#E5322D] border-r border-dashed border-red-200">
                        {sigMode === 'simple' ? (
                          <PenTool size={18} />
                        ) : (
                          <ShieldCheck size={18} />
                        )}
                      </div>
                      <div className="flex-1 flex flex-col items-center justify-center py-2 px-2 overflow-hidden">
                        {sigMode === 'simple' ? (
                          vTab === 'Draw' && drawnSignature ? (
                            <img src={drawnSignature} className="h-8 object-contain" alt="Drawn signature" />
                          ) : vTab === 'Upload' && uploadedSig ? (
                            <img src={uploadedSig} className="h-8 object-contain" alt="Uploaded signature" />
                          ) : fullName.trim() ? (
                            <span
                              className="text-xl truncate max-w-full"
                              style={{
                                fontFamily: `"${SIGNATURE_FONTS[selectedStyle]}", cursive, sans-serif`,
                                color: sigColor,
                              }}
                            >
                              {fullName}
                            </span>
                          ) : (
                            <span className="text-xs font-semibold text-gray-500">
                              Click to create signature
                            </span>
                          )
                        ) : (
                          <>
                            <span className="text-xs font-bold text-gray-800">
                              Name + Date + Ref ID
                            </span>
                            <span className="text-[10px] text-gray-500">
                              Visual stamp (not PKI cert)
                            </span>
                          </>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setHTab('Signature');
                          setShowSignatureModal(true);
                        }}
                        aria-label="Edit signature"
                        className="p-3 self-stretch text-gray-400 hover:text-[#E5322D] border-l border-gray-200 cursor-pointer"
                      >
                        <Edit3 size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Optional Fields */}
                  <div>
                    <p className="text-xs font-bold text-gray-500 uppercase mb-2.5">
                      Additional Fields
                    </p>
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => addElement('initials')}
                        className="w-full border border-gray-200 border-dashed rounded-lg bg-white hover:bg-gray-50 dark:hover:bg-slate-700 flex items-center shadow-sm overflow-hidden cursor-pointer"
                      >
                        <div className="bg-gray-100 p-3 flex items-center justify-center text-gray-600 border-r border-dashed border-gray-200 w-11">
                          <span className="text-[10px] font-bold">IN</span>
                        </div>
                        <span className="text-sm font-bold text-gray-700 px-3 flex-1 text-left">
                          Initials
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => addElement('name')}
                        className="w-full border border-gray-200 border-dashed rounded-lg bg-white hover:bg-gray-50 dark:hover:bg-slate-700 flex items-center shadow-sm overflow-hidden cursor-pointer"
                      >
                        <div className="bg-gray-100 p-3 flex items-center justify-center text-gray-500 border-r border-dashed border-gray-200 w-11">
                          <User size={16} />
                        </div>
                        <span className="text-sm font-bold text-gray-700 px-3">Full Name</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => addElement('date')}
                        className="w-full border border-gray-200 border-dashed rounded-lg bg-white hover:bg-gray-50 dark:hover:bg-slate-700 flex items-center shadow-sm overflow-hidden cursor-pointer"
                      >
                        <div className="bg-gray-100 p-3 flex items-center justify-center text-gray-500 border-r border-dashed border-gray-200 w-11">
                          <Calendar size={16} />
                        </div>
                        <span className="text-sm font-bold text-gray-700 px-3">Today's Date</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => addElement('text')}
                        className="w-full border border-gray-200 border-dashed rounded-lg bg-white hover:bg-gray-50 dark:hover:bg-slate-700 flex items-center shadow-sm overflow-hidden cursor-pointer"
                      >
                        <div className="bg-gray-100 p-3 flex items-center justify-center text-gray-500 border-r border-dashed border-gray-200 w-11">
                          <Type size={16} />
                        </div>
                        <span className="text-sm font-bold text-gray-700 px-3">Custom Text</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => addElement('stamp')}
                        className="w-full border border-gray-200 border-dashed rounded-lg bg-white hover:bg-gray-50 dark:hover:bg-slate-700 flex items-center shadow-sm overflow-hidden cursor-pointer"
                      >
                        <div className="bg-gray-100 p-3 flex items-center justify-center text-gray-500 border-r border-dashed border-gray-200 w-11">
                          <Stamp size={16} />
                        </div>
                        <span className="text-sm font-bold text-gray-700 px-3">
                          Company Stamp
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Honest Lock / Encryption Note */}
                  <div className="border-t border-gray-200 pt-4 text-xs text-gray-500 leading-relaxed flex items-start gap-2">
                    <Lock size={15} className="text-gray-400 shrink-0 mt-0.5" />
                    <span>
                      Want to lock your signed PDF with a password? Download here and use{' '}
                      <Link
                        href="/protect-pdf"
                        className="text-[#E5322D] font-semibold hover:underline"
                      >
                        Protect PDF
                      </Link>
                      .
                    </span>
                  </div>
                </div>

                <div className="p-4 border-t border-gray-200 bg-gray-50 shrink-0">
                  <button
                    type="button"
                    onClick={applySignatureAndDownload}
                    disabled={isProcessing || activeFileElementCount === 0}
                    className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-white font-bold text-base bg-[#E5322D] hover:bg-red-700 transition shadow-md disabled:bg-gray-400 cursor-pointer"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="animate-spin" size={19} /> Signing...
                      </>
                    ) : (
                      <>
                        Sign & Download <ArrowRightCircle size={19} />
                      </>
                    )}
                  </button>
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
                <Monitor size={16} /> Document
              </button>
              <button
                type="button"
                onClick={() => setMobileView('options')}
                className={`flex-1 flex flex-col items-center justify-center gap-1 font-bold text-[10px] cursor-pointer ${
                  mobileView === 'options' ? 'text-[#E5322D] bg-red-50' : 'text-gray-500'
                }`}
              >
                <PenTool size={16} /> Options
              </button>
              <button
                type="button"
                onClick={applySignatureAndDownload}
                disabled={isProcessing || activeFileElementCount === 0}
                className="flex-1 flex flex-col items-center justify-center gap-1 font-bold text-[10px] text-white bg-[#E5322D] disabled:bg-gray-400 cursor-pointer"
              >
                {isProcessing ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Download size={16} />
                )}
                Sign
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: SIGNED DOWNLOAD SCREEN */}
        {step === 4 && (
          <div className="max-w-2xl w-full mx-auto px-4 py-16 text-center">
            <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-8 sm:p-10">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5">
                <CheckCircle2 size={36} className="text-green-600" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3 tracking-tight">
                PDF File Has Been Signed!
              </h2>
              <p className="text-sm sm:text-base text-gray-600 mb-7">
                Your signatures and fields have been embedded locally inside your browser.
              </p>

              <div className="flex flex-wrap justify-center gap-3 mb-6">
                {downloadUrl && (
                  <a
                    href={downloadUrl}
                    download={downloadName || 'Signed_Document.pdf'}
                    className="inline-flex items-center gap-2 bg-[#E5322D] hover:bg-red-700 text-white font-bold px-6 py-3 rounded-xl shadow-sm transition"
                  >
                    <Download size={18} /> Download Signed PDF
                  </a>
                )}
                <button
                  type="button"
                  onClick={resetAll}
                  className="inline-flex items-center gap-2 bg-gray-900 hover:bg-black text-white font-bold px-6 py-3 rounded-xl transition cursor-pointer"
                >
                  <RefreshCw size={17} /> Sign Another PDF
                </button>
                <button
                  type="button"
                  onClick={resetAll}
                  className="inline-flex items-center gap-2 bg-white border border-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-700 font-semibold px-4 py-3 rounded-xl transition cursor-pointer"
                  title="Clear file from memory"
                >
                  <Trash2 size={17} /> Clear
                </button>
              </div>
              <ChainActions
  fileUrl={downloadUrl}
  fileName={downloadName || 'Signed_Document.pdf'}
  currentTool="sign-pdf"
/>
```[cite: 26]

              <div className="flex flex-wrap justify-center gap-4 text-xs font-semibold text-gray-600 pt-4 border-t border-gray-100">
                <Link href="/protect-pdf" className="hover:text-[#E5322D] transition">
                  Protect with Password →
                </Link>
                <Link href="/compress-pdf" className="hover:text-[#E5322D] transition">
                  Compress PDF →
                </Link>
                <Link href="/edit-pdf" className="hover:text-[#E5322D] transition">
                  Edit PDF →
                </Link>
              </div>
            </div>
          </div>
        )}
      </main>

      {step !== 2 && <Footer />}

      {/* SIGNATURE & STAMP MODAL */}
      {showSignatureModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-[780px] max-h-[95vh] flex flex-col rounded-xl shadow-2xl overflow-hidden">
            <div className="flex justify-between items-center bg-gray-50 border-b border-gray-200 p-4 px-5 shrink-0">
              <h3 className="text-lg font-bold text-gray-800">
                Set Your Signature Details
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowSignatureModal(false);
                  setPendingStampAdd(false);
                }}
                className="text-gray-500 hover:text-[#E5322D] border border-gray-200 px-3 py-1 rounded-md text-xs font-bold bg-white shadow-sm cursor-pointer"
              >
                Cancel
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto flex-grow">
              <div className="flex flex-col md:flex-row gap-4 mb-5">
                <div className="flex-grow">
                  <label
                    htmlFor="sign-full-name"
                    className="block text-xs font-bold text-gray-700 mb-1.5 flex items-center gap-1.5"
                  >
                    <User size={13} /> Full name
                  </label>
                  <input
                    id="sign-full-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full border border-gray-300 rounded-lg p-2.5 bg-gray-50 focus:bg-white focus:ring-1 focus:ring-[#E5322D] outline-none font-medium text-gray-800 text-sm"
                  />
                </div>
                <div className="w-full md:w-32">
                  <label
                    htmlFor="sign-initials"
                    className="block text-xs font-bold text-gray-700 mb-1.5"
                  >
                    Initials
                  </label>
                  <input
                    id="sign-initials"
                    type="text"
                    value={initials}
                    onChange={(e) => setInitials(e.target.value)}
                    placeholder="e.g., JD"
                    maxLength={5}
                    className="w-full border border-gray-300 rounded-lg p-2.5 bg-gray-50 focus:bg-white focus:ring-1 focus:ring-[#E5322D] outline-none font-medium text-gray-800 text-center text-sm"
                  />
                </div>
              </div>

              <div className="flex border-b border-gray-200 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setHTab('Signature')}
                  className={`px-5 py-2.5 font-bold text-xs sm:text-sm flex items-center gap-2 border-b-2 whitespace-nowrap cursor-pointer ${
                    hTab === 'Signature'
                      ? 'text-[#E5322D] border-[#E5322D]'
                      : 'text-gray-500 border-transparent hover:text-gray-800'
                  }`}
                >
                  <PenTool size={15} /> Signature
                </button>
                <button
                  type="button"
                  onClick={() => setHTab('Initials')}
                  className={`px-5 py-2.5 font-bold text-xs sm:text-sm flex items-center gap-2 border-b-2 whitespace-nowrap cursor-pointer ${
                    hTab === 'Initials'
                      ? 'text-[#E5322D] border-[#E5322D]'
                      : 'text-gray-500 border-transparent hover:text-gray-800'
                  }`}
                >
                  <span className="font-black text-xs border-b border-gray-400">IN</span> Initials
                </button>
                <button
                  type="button"
                  onClick={() => setHTab('Stamp')}
                  className={`px-5 py-2.5 font-bold text-xs sm:text-sm flex items-center gap-2 border-b-2 whitespace-nowrap cursor-pointer ${
                    hTab === 'Stamp'
                      ? 'text-[#E5322D] border-[#E5322D]'
                      : 'text-gray-500 border-transparent hover:text-gray-800'
                  }`}
                >
                  <Stamp size={15} /> Company Stamp
                </button>
              </div>

              <div className="bg-gray-100 rounded-b-xl flex flex-col md:flex-row min-h-[260px] border border-gray-200 border-t-0">
                {(hTab === 'Signature' || hTab === 'Initials') && (
                  <div className="w-full md:w-16 bg-gray-200 border-b md:border-b-0 md:border-r border-gray-300 flex flex-row md:flex-col shrink-0">
                    <button
                      type="button"
                      onClick={() => setVTab('Type')}
                      title="Type"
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
                      title="Draw"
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
                      title="Upload"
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

                <div className="flex-grow p-4 flex flex-col overflow-hidden justify-center">
                  {(hTab === 'Signature' || hTab === 'Initials') &&
                    (vTab === 'Type' || vTab === 'Draw') && (
                      <div className="flex justify-end items-center gap-2 mb-3">
                        <Palette size={15} className="text-gray-400" />
                        {SIG_COLORS.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setSigColor(c)}
                            aria-label={`Ink color ${c}`}
                            style={{ backgroundColor: c }}
                            className={`w-6 h-6 rounded-full border border-gray-300 transition-transform cursor-pointer ${
                              sigColor === c
                                ? 'scale-110 ring-2 ring-offset-1 ring-gray-400'
                                : 'opacity-75 hover:opacity-100'
                            }`}
                          />
                        ))}
                      </div>
                    )}

                  {(hTab === 'Signature' || hTab === 'Initials') && vTab === 'Type' && (
                    <div className="flex flex-col gap-2 h-[220px] overflow-y-auto pr-1">
                      {SIGNATURE_FONTS.map((font, index) => (
                        <label
                          key={font}
                          className={`flex items-center gap-3 px-4 py-2.5 rounded-md cursor-pointer border ${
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
                            {hTab === 'Signature'
                              ? fullName.trim() || 'Your Signature'
                              : getInitialsFallback() || 'JD'}
                          </span>
                        </label>
                      ))}
                    </div>
                  )}

                  {(hTab === 'Signature' || hTab === 'Initials') && vTab === 'Draw' && (
                    <div className="flex flex-col items-center gap-2 w-full">
                      <canvas
                        ref={canvasRef}
                        onMouseDown={startDrawing}
                        onMouseMove={draw}
                        onMouseUp={stopDrawing}
                        onMouseLeave={stopDrawing}
                        onTouchStart={startDrawing}
                        onTouchMove={draw}
                        onTouchEnd={stopDrawing}
                        className="w-full h-[185px] border border-gray-300 rounded cursor-crosshair shadow-inner touch-none"
                        style={{ backgroundColor: '#ffffff' }}
                        width={520}
                        height={200}
                      />
                      <div className="flex justify-between w-full text-xs text-gray-500 px-1">
                        <span>Draw your signature inside the box</span>
                        <button
                          type="button"
                          onClick={clearCanvas}
                          className="hover:text-[#E5322D] underline cursor-pointer"
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                  )}

                  {(hTab === 'Signature' || hTab === 'Initials') && vTab === 'Upload' && (
                    <div className="min-h-[190px] flex items-center justify-center border-2 border-dashed border-gray-300 bg-white rounded-lg p-4">
                      <div className="text-center flex flex-col items-center">
                        {uploadedSig ? (
                          <>
                            <img
                              src={uploadedSig}
                              alt="Uploaded signature"
                              className="max-h-[120px] max-w-full object-contain mb-3"
                            />
                            <button
                              type="button"
                              onClick={() => setUploadedSig(null)}
                              className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                            >
                              Remove Image
                            </button>
                          </>
                        ) : (
                          <>
                            <input
                              type="file"
                              id="sig-upload-input"
                              accept="image/*"
                              onChange={(e) => handleImageUpload(e, 'sig')}
                              className="hidden"
                            />
                            <label
                              htmlFor="sig-upload-input"
                              className="border border-gray-300 text-gray-700 font-bold px-5 py-2 rounded-lg hover:bg-gray-50 cursor-pointer text-sm"
                            >
                              Upload Signature Image
                            </label>
                            <p className="text-xs text-gray-500 mt-2">
                              PNG, JPG, or WebP supported
                            </p>
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  {hTab === 'Stamp' && (
                    <div className="min-h-[190px] flex items-center justify-center border-2 border-dashed border-gray-300 bg-white rounded-lg p-4">
                      <div className="text-center flex flex-col items-center">
                        {uploadedStamp ? (
                          <>
                            <img
                              src={uploadedStamp}
                              alt="Uploaded company stamp"
                              className="max-h-[135px] max-w-full object-contain mb-3"
                            />
                            <button
                              type="button"
                              onClick={() => setUploadedStamp(null)}
                              className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                            >
                              Remove Stamp
                            </button>
                          </>
                        ) : (
                          <>
                            <input
                              type="file"
                              id="stamp-upload-input"
                              accept="image/*"
                              onChange={(e) => handleImageUpload(e, 'stamp')}
                              className="hidden"
                            />
                            <label
                              htmlFor="stamp-upload-input"
                              className="border border-[#E5322D] text-[#E5322D] font-bold px-5 py-2 rounded-lg hover:bg-red-50 cursor-pointer text-sm"
                            >
                              Upload Company Stamp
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

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={applyModalSettings}
                  className="bg-[#E5322D] hover:bg-red-700 text-white font-bold py-2.5 px-8 rounded-xl transition shadow-md w-full md:w-auto cursor-pointer"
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

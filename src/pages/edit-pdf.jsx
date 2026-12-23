import React, { useState, useRef, useEffect, useCallback } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import dynamic from 'next/dynamic';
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
  Scissors,
  FileSignature,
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

const FAQS = [
  {
    q: 'Are my PDF files uploaded to a server when I edit them?',
    a: 'No. The Edit PDF workspace runs directly inside your browser using pdf-lib and react-pdf, so your documents stay on your device from upload to export.',
  },
  {
    q: 'What can I add or edit on a PDF page?',
    a: 'You can add custom text, place colored cover boxes to replace existing words visually, insert PNG/JPG/WebP images, draw freehand annotations, highlight sections, add rectangles or circles, and stamp typed, drawn, or uploaded signatures and company stamps.',
  },
  {
    q: 'Does the blackout box permanently remove underlying PDF text?',
    a: 'The blackout box in Edit PDF draws a solid black rectangle over the visual layer of the page, so underlying text streams may still remain selectable. For permanent content removal, use the dedicated Redact PDF tool.',
  },
  {
    q: 'How do I password protect an edited PDF?',
    a: 'After exporting your edited PDF from this editor, open the Protect PDF tool to apply password encryption.',
  },
];

const RELATED_TOOLS = [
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
    desc: 'Remove sensitive personal text before sharing.',
    icon: ShieldCheck,
    color: 'text-gray-800',
  },
  {
    name: 'Watermark',
    href: '/watermark',
    desc: 'Stamp repeating text or logo watermarks across pages.',
    icon: Type,
    color: 'text-pink-600',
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
  {
    name: 'Split PDF',
    href: '/split-pdf',
    desc: 'Extract specific pages into standalone PDF files.',
    icon: Scissors,
    color: 'text-orange-500',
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
        'Free browser-based PDF editor to add text, replace words visually, insert images, highlight, draw, place shapes, and add signatures without uploading files.',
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

function hexToRgb(hex) {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || '');
  if (!match) return rgb(0, 0, 0);
  return rgb(
    parseInt(match[1], 16) / 255,
    parseInt(match[2], 16) / 255,
    parseInt(match[3], 16) / 255
  );
}

// Convert non-WinAnsi characters safely so pdf-lib StandardFonts never crash export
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
  // Convert WebP / GIF / BMP / SVG to PNG before embedding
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

export default function EditPdf() {
  const [workerReady, setWorkerReady] = useState(false);

  const [files, setFiles] = useState([]);
  const [activeFileIndex, setActiveFileIndex] = useState(0);
  const activeFile = files[activeFileIndex] || null;
  const filesRef = useRef([]);

  const [numPages, setNumPages] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(1.0);
  const [mobileView, setMobileView] = useState('pdf');
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  // Elements state
  const [elements, setElements] = useState([]);
  const [activeElementId, setActiveElementId] = useState(null);

  // Global tool properties
  const [toolColor, setToolColor] = useState('#000000');
  const [boxBgColor, setBoxBgColor] = useState('#FFFFFF');
  const [highlightColor, setHighlightColor] = useState('#FDE047');
  const [textSize, setTextSize] = useState(14);
  const [isBold, setIsBold] = useState(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [toast, setToast] = useState(null);
  const [step, setStep] = useState(1);

  // Exported download state (for manual re-download button on step 4)
  const [downloadUrl, setDownloadUrl] = useState('');
  const [downloadName, setDownloadName] = useState('');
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

  // Lazy-load Google handwriting fonts only when Signature Modal opens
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

  // Keep refs in sync for safe unmount cleanup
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

  // Configure stroke style when drawing canvases mount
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
    if (step === 1) setStep(2);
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
    setCurrentPage(1);
    setActiveFileIndex(0);
    setActiveElementId(null);
    setNumPages(null);
    setDownloadUrl('');
    setDownloadName('');
    setErrorMsg('');
    setStep(1);
  };

  const onDocumentLoadSuccess = ({ numPages: total }) => {
    setNumPages(total);
    setCurrentPage(1);
  };

  const updateElement = (id, newProps) => {
    setElements((prev) =>
      prev.map((el) => (el.id === id ? { ...el, ...newProps } : el))
    );
  };

  const handlePropChange = (prop, value) => {
    if (prop === 'color') {
      setToolColor(value);
      if (activeElementId) {
        updateElement(activeElementId, { color: value });
        const active = elements.find((el) => el.id === activeElementId);
        if (active?.type === 'highlight') setHighlightColor(value);
      }
      return;
    }
    if (prop === 'highlightColor') {
      setHighlightColor(value);
      if (activeElementId) {
        const active = elements.find((el) => el.id === activeElementId);
        if (active?.type === 'highlight') {
          updateElement(activeElementId, { color: value });
        }
      }
      return;
    }
    if (prop === 'size') setTextSize(value);
    if (prop === 'isBold') setIsBold(value);
    if (prop === 'bgColor') setBoxBgColor(value);

    if (activeElementId) {
      updateElement(activeElementId, { [prop]: value });
    }
  };

  const handleSelectElement = (e, el) => {
    e.stopPropagation();
    setActiveElementId(el.id);

    if (el.type === 'highlight' && el.color) {
      setHighlightColor(el.color);
    } else if (el.color) {
      setToolColor(el.color);
    }
    if (el.size) setTextSize(el.size);
    if (el.isBold !== undefined) setIsBold(el.isBold);
    if (el.bgColor) setBoxBgColor(el.bgColor);
  };

  const addElement = (type) => {
    let value = '';
    let fontStyle = 'Helvetica, Arial, sans-serif';
    let isImage = false;
    let imgData = null;
    let finalColor = toolColor;
    const finalBold = isBold;
    const finalBgColor = boxBgColor;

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
      isImage,
      imgData,
      color: type === 'highlight' ? highlightColor : type === 'redact' ? '#000000' : finalColor,
      size: textSize,
      isBold: finalBold,
      bgColor: finalBgColor,
    };

    setElements((prev) => [...prev, newElement]);
    setActiveElementId(newElement.id);
    setMobileView('pdf');
  };

  const applyModalSettings = () => {
    if (hTab === 'Signature' && vTab === 'Draw' && sigCanvasRef.current && hasDrawnInModal) {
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
          'Password-protected PDFs cannot be edited directly in the browser. Please unlock it first with Unlock PDF.'
        );
      }

      const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const helveticaBoldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

      const currentFileElements = elements.filter(
        (el) => el.fileIndex === activeFileIndex
      );
      let hadUnsupportedChars = false;

      for (const el of currentFileElements) {
        if (el.page < 1 || el.page > pdfDoc.getPageCount()) continue;
        const page = pdfDoc.getPages()[el.page - 1];
        const { height: pdfHeight } = page.getSize();

        const actualX = el.x;
        const actualW = el.width;
        const actualH = el.height;
        const actualY = pdfHeight - el.y - actualH;

        if (el.type === 'text' || el.type === 'replaceText') {
          if (el.type === 'replaceText') {
            page.drawRectangle({
              x: actualX,
              y: actualY,
              width: actualW,
              height: actualH,
              color: hexToRgb(el.bgColor || '#FFFFFF'),
              opacity: 1,
            });
          }

          const font = el.isBold ? helveticaBoldFont : helveticaFont;
          const fontSize = Math.max(6, Number(el.size) || 12);
          const lineHeight = fontSize * 1.2;
          const { safe, replaced } = sanitizeWinAnsiText(el.value);
          if (replaced) hadUnsupportedChars = true;

          const lines = wrapTextLines(safe, actualW - 8, font, fontSize);
          let cursorY = pdfHeight - el.y - fontSize - 2;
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
      const outName = `Edited_${activeFile.name}`;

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
          'Some special/non-Latin characters were replaced with "?" in standard PDF fonts.',
          'error'
        );
      } else {
        showToast('PDF exported successfully!', 'success');
      }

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

  return (
    <div
      className={`min-h-screen flex flex-col font-sans bg-[#F5F5F7] text-gray-900 ${
        step === 2 ? 'overflow-hidden h-screen' : ''
      }`}
    >
      <Head>
        <title>Edit PDF Online Free — Add Text, Images & Signatures | MasterPdf</title>
        <meta
          name="description"
          content="Edit PDF files online for free right in your browser with MasterPdf. Add or replace text, insert images, highlight, draw, place signatures, and add shapes."
        />
        <meta name="robots" content="index, follow" />
        <meta
          property="og:title"
          content="Edit PDF Online Free — Add Text, Images & Signatures | MasterPdf"
        />
        <meta
          property="og:description"
          content="Browser-based PDF editor: add text, cover & replace words, insert images, highlight, draw, and stamp signatures locally with zero server uploads."
        />
        <meta property="og:url" content={PAGE_URL} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="MasterPdf" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta
          name="twitter:title"
          content="Edit PDF Online Free | MasterPdf"
        />
        <meta
          name="twitter:description"
          content="Add text, images, highlights, shapes, freehand drawings, and signatures to PDFs right inside your browser."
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
        {/* STEP 1: SSR-Friendly Landing & Uploader */}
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
                <Edit3 size={14} /> Free Browser-Based PDF Editor
              </div>
              <h1 className="text-3xl sm:text-5xl font-bold text-gray-900 mb-4 tracking-tight">
                Edit PDF Document Online
              </h1>
              <p className="text-base sm:text-lg text-gray-600 mb-8 max-w-2xl mx-auto leading-relaxed">
                Add text, visually cover and replace words, insert PNG/JPG images, highlight,
                draw freehand, add shapes, and place signatures directly inside your browser—your
                files stay on your device.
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
                or drag and drop PDF file(s) here • 100% local processing
              </p>

              {errorMsg && (
                <div className="mt-6 max-w-xl mx-auto flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-xl text-left">
                  <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </div>

            {/* SEO Content: How to Edit */}
            <section className="mb-14">
              <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
                How to Edit a PDF in Your Browser
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                  <span className="inline-flex w-8 h-8 rounded-full bg-red-100 text-[#E5322D] font-bold text-sm items-center justify-center mb-3">
                    1
                  </span>
                  <h3 className="font-bold text-gray-900 mb-2">Open Your PDF</h3>
                  <p className="text-sm text-gray-600">
                    Choose or drop one or more unlocked PDF files. Pages load locally inside your
                    browser memory without uploading them to a remote server.
                  </p>
                </div>
                <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                  <span className="inline-flex w-8 h-8 rounded-full bg-red-100 text-[#E5322D] font-bold text-sm items-center justify-center mb-3">
                    2
                  </span>
                  <h3 className="font-bold text-gray-900 mb-2">Annotate & Sign</h3>
                  <p className="text-sm text-gray-600">
                    Add text boxes, cover-and-replace boxes, highlights, shapes, freehand drawings,
                    images, signatures, or stamps—then drag and resize them freely on any page.
                  </p>
                </div>
                <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                  <span className="inline-flex w-8 h-8 rounded-full bg-red-100 text-[#E5322D] font-bold text-sm items-center justify-center mb-3">
                    3
                  </span>
                  <h3 className="font-bold text-gray-900 mb-2">Export Immediately</h3>
                  <p className="text-sm text-gray-600">
                    Click Export to embed all annotations into your PDF and download the updated
                    file right away. Need encryption? Follow up with Protect PDF.
                  </p>
                </div>
              </div>
            </section>

            {/* SEO Content: Privacy & Note on Redaction */}
            <section className="max-w-4xl mx-auto bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 shadow-sm mb-14 flex items-start gap-4">
              <ShieldCheck size={28} className="text-green-600 shrink-0 mt-1" />
              <div>
                <h2 className="text-lg font-bold text-gray-900 mb-1.5">
                  Browser-Only Editing & Redaction Note
                </h2>
                <p className="text-sm text-gray-600 leading-relaxed">
                  All edits, drawings, and images are processed locally using{' '}
                  <strong>pdf-lib</strong>. Please note that the Blackout box in this editor adds a
                  visual cover layer only—if you need to remove confidential text permanently, use{' '}
                  <Link href="/redact-pdf" className="text-[#E5322D] font-semibold hover:underline">
                    Redact PDF
                  </Link>
                  . To add password protection afterwards, open{' '}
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

        {/* STEP 2: ACTIVE EDITOR WORKSPACE */}
        {step === 2 && activeFile && (
          <div className="w-full h-full flex flex-col bg-white shadow-lg overflow-hidden">
            {/* Top Toolbar */}
            <div className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-2 sm:px-4 shrink-0 w-full z-20 shadow-sm overflow-x-auto">
              <div className="flex items-center gap-1 sm:gap-2 min-w-max">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    addElement('text');
                  }}
                  className="flex items-center gap-1.5 hover:bg-gray-100 dark:hover:bg-slate-700 p-2 rounded-lg text-gray-700 transition cursor-pointer"
                  title="Add Text"
                >
                  <Type size={18} className="text-[#E5322D]" />
                  <span className="text-xs font-bold hidden sm:block">Text</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    addElement('replaceText');
                  }}
                  className="flex items-center gap-1.5 hover:bg-gray-100 dark:hover:bg-slate-700 p-2 rounded-lg text-gray-700 transition cursor-pointer"
                  title="Cover & Replace Text"
                >
                  <Edit3 size={18} className="text-blue-500" />
                  <span className="text-xs font-bold hidden sm:block">Replace</span>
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
                  className="flex items-center gap-1.5 hover:bg-gray-100 dark:hover:bg-slate-700 p-2 rounded-lg text-gray-700 transition cursor-pointer"
                  title="Add Image"
                >
                  <ImageIcon size={18} className="text-[#E5322D]" />
                  <span className="text-xs font-bold hidden sm:block">Image</span>
                </label>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setHasDrawnFreehand(false);
                    setShowDrawModal(true);
                  }}
                  className="flex items-center gap-1.5 hover:bg-gray-100 dark:hover:bg-slate-700 p-2 rounded-lg text-gray-700 transition cursor-pointer"
                  title="Freehand Draw"
                >
                  <PenTool size={18} className="text-[#E5322D]" />
                  <span className="text-xs font-bold hidden sm:block">Draw</span>
                </button>

                <div className="w-px h-6 bg-gray-300 mx-1" />

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    addElement('highlight');
                  }}
                  className="flex items-center gap-1.5 hover:bg-gray-100 dark:hover:bg-slate-700 p-2 rounded-lg text-gray-700 transition cursor-pointer"
                  title="Highlight Box"
                >
                  <Highlighter size={18} style={{ color: highlightColor }} />
                  <span className="text-xs font-bold hidden xl:block">Highlight</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    addElement('redact');
                  }}
                  className="flex items-center gap-1.5 hover:bg-gray-100 dark:hover:bg-slate-700 p-2 rounded-lg text-gray-700 transition cursor-pointer"
                  title="Visual Blackout Box"
                >
                  <Square size={18} className="text-black fill-black" />
                  <span className="text-xs font-bold hidden xl:block">Blackout</span>
                </button>

                <div className="w-px h-6 bg-gray-300 mx-1" />

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    addElement('rect');
                  }}
                  className="flex items-center gap-1.5 hover:bg-gray-100 dark:hover:bg-slate-700 p-2 rounded-lg text-gray-700 transition cursor-pointer"
                  title="Rectangle"
                >
                  <Square size={18} className="text-[#E5322D]" />
                  <span className="text-xs font-bold hidden xl:block">Shape</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    addElement('circle');
                  }}
                  className="flex items-center gap-1.5 hover:bg-gray-100 dark:hover:bg-slate-700 p-2 rounded-lg text-gray-700 transition cursor-pointer"
                  title="Circle"
                >
                  <Circle size={18} className="text-[#E5322D]" />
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
                  <span className="hidden sm:block">Export</span>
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
                className={`w-32 sm:w-40 lg:w-48 bg-gray-100 border-r border-gray-300 p-4 flex-col items-center gap-4 overflow-y-auto shrink-0 z-10 ${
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
                  <p className="text-xs text-gray-500">Loading preview...</p>
                )}
              </div>

              {/* Center Document Canvas */}
              <div
                className={`flex-grow flex-col relative min-w-0 ${
                  mobileView === 'pdf' ? 'flex' : 'hidden lg:flex'
                }`}
              >
                {/* Floating Page Controls */}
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

                    {/* Draggable / Resizable Overlay Elements */}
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
                                ? el.bgColor
                                : undefined,
                            opacity: el.type === 'highlight' ? 0.5 : 1,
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
                                color: el.color,
                                fontWeight: el.isBold ? 'bold' : 'normal',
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

                <div className="p-4 overflow-y-auto flex-grow space-y-6">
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

                  {/* Text Formatting */}
                  <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                    <p className="text-xs font-bold text-gray-500 uppercase mb-3">
                      Text Formatting
                    </p>
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-sm font-bold text-gray-700">Bold Text</span>
                      <button
                        type="button"
                        onClick={() => handlePropChange('isBold', !isBold)}
                        aria-pressed={isBold}
                        className={`p-2 rounded transition-colors cursor-pointer ${
                          isBold
                            ? 'bg-gray-800 text-white'
                            : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                      >
                        <Bold size={16} />
                      </button>
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-bold text-gray-700 flex items-center gap-1">
                          <Type size={14} className="text-[#E5322D]" /> Size
                        </span>
                        <span className="text-xs font-bold text-gray-500">
                          {textSize}px
                        </span>
                      </div>
                      <input
                        type="range"
                        min="8"
                        max="72"
                        value={textSize}
                        onChange={(e) =>
                          handlePropChange('size', Number(e.target.value))
                        }
                        className="w-full accent-[#E5322D]"
                      />
                    </div>
                  </div>

                  {/* Text / Shape Color */}
                  <div>
                    <p className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2">
                      <Palette size={14} className="text-[#E5322D]" /> Text / Shape Color
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {TEXT_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => handlePropChange('color', c)}
                          aria-label={`Select color ${c}`}
                          style={{ backgroundColor: c }}
                          className={`w-7 h-7 rounded-full border border-gray-300 transition-transform cursor-pointer ${
                            toolColor === c
                              ? 'scale-110 ring-2 ring-offset-2 ring-gray-400 shadow-md'
                              : 'hover:scale-105 shadow-sm'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Replace Box Background Color */}
                  <div>
                    <p className="text-sm font-bold text-gray-800 mb-2 flex items-center gap-2">
                      <Square size={14} className="text-[#E5322D]" /> Replace Box Background
                    </p>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={boxBgColor}
                        onChange={(e) => handlePropChange('bgColor', e.target.value)}
                        aria-label="Pick box background color"
                        className="w-10 h-10 p-0 border border-gray-300 rounded cursor-pointer bg-white"
                      />
                      <span className="text-xs font-medium text-gray-500">
                        Match page paper color
                      </span>
                    </div>
                  </div>

                  {/* Highlight Color */}
                  <div>
                    <p className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2">
                      <Highlighter size={14} className="text-[#E5322D]" /> Highlight Color
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {HIGHLIGHT_COLORS.map((c) => (
                        <button
                          key={c.name}
                          type="button"
                          onClick={() => handlePropChange('highlightColor', c.hex)}
                          aria-label={`Highlight ${c.name}`}
                          title={c.name}
                          style={{ backgroundColor: c.hex }}
                          className={`w-7 h-7 rounded-sm border border-gray-200 transition-transform cursor-pointer ${
                            highlightColor === c.hex
                              ? 'scale-110 ring-2 ring-offset-2 ring-gray-400 shadow-md'
                              : 'hover:scale-105 shadow-sm'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Signature & Stamp Controls */}
                  <div className="border-t border-gray-200 pt-5 space-y-2">
                    <p className="text-xs font-bold text-gray-500 uppercase mb-2">
                      Signatures & Stamps
                    </p>
                    <button
                      type="button"
                      onClick={() => addElement('signature')}
                      className="w-full bg-white border border-gray-300 text-gray-800 py-2 rounded-lg text-sm font-bold hover:bg-gray-50 dark:hover:bg-slate-700 flex items-center justify-center gap-2 transition cursor-pointer"
                    >
                      <PenTool size={15} /> Add Signature
                    </button>
                    <button
                      type="button"
                      onClick={() => addElement('stamp')}
                      className="w-full bg-white border border-gray-300 text-gray-800 py-2 rounded-lg text-sm font-bold hover:bg-gray-50 dark:hover:bg-slate-700 flex items-center justify-center gap-2 transition cursor-pointer"
                    >
                      <Stamp size={15} /> Add Stamp
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setHTab('Signature');
                        setShowSignatureModal(true);
                      }}
                      className="w-full text-xs font-semibold text-[#E5322D] hover:underline py-1 cursor-pointer"
                    >
                      Configure Signature / Stamp
                    </button>
                  </div>

                  <p className="text-[11px] text-gray-500 leading-relaxed border-t border-gray-100 pt-4">
                    Need password encryption? Export here, then open{' '}
                    <Link href="/protect-pdf" className="text-[#E5322D] font-semibold hover:underline">
                      Protect PDF
                    </Link>
                    .
                  </p>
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

        {/* STEP 4: DOWNLOAD COMPLETE */}
        {step === 4 && (
          <div className="max-w-2xl w-full mx-auto px-4 py-16 text-center">
            <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-8 sm:p-10">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5">
                <CheckCircle2 size={36} className="text-green-600" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3 tracking-tight">
                Your Edited PDF is Ready!
              </h2>
              <p className="text-sm sm:text-base text-gray-600 mb-7">
                Your text, images, drawings, and visual annotations have been embedded into the PDF
                locally inside your browser.
              </p>

              <div className="flex flex-wrap justify-center gap-3 mb-6">
                {downloadUrl && (
                  <a
                    href={downloadUrl}
                    download={downloadName || 'Edited_Document.pdf'}
                    className="inline-flex items-center gap-2 bg-[#E5322D] hover:bg-red-700 text-white font-bold px-6 py-3 rounded-xl shadow-sm transition"
                  >
                    <Download size={18} /> Download PDF Again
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

              <div className="flex flex-wrap justify-center gap-4 text-xs font-semibold text-gray-600 pt-4 border-t border-gray-100">
                <Link href="/protect-pdf" className="hover:text-[#E5322D] transition">
                  Protect with Password →
                </Link>
                <Link href="/compress-pdf" className="hover:text-[#E5322D] transition">
                  Compress PDF →
                </Link>
                <Link href="/redact-pdf" className="hover:text-[#E5322D] transition">
                  Redact Sensitive Text →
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

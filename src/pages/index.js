import React, { useState, useMemo, useRef, useEffect } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import {
  CheckCircle2,
  Merge,
  Scissors,
  Minimize2,
  FileText,
  Presentation,
  FileSpreadsheet,
  PenTool,
  ImageIcon,
  FileSignature,
  Type,
  RotateCw,
  Globe,
  Unlock,
  Lock,
  Layers,
  FileDigit,
  Wrench,
  ListOrdered,
  Scan,
  ScanText,
  SplitSquareHorizontal,
  Shield,
  Crop,
  FormInput,
  MessageSquare,
  Languages,
  FileCode2,
  Eraser,
  Search,
  ChevronDown,
  ShieldCheck,
  Cpu,
  Cloud,
  Sparkles,
  ArrowRight,
  X,
} from 'lucide-react';

const SITE_URL = 'https://pdftools.suhelansari.tech';

const THEME_STYLES = {
  red: {
    icon3d:
      'from-rose-500 via-red-500 to-rose-700 shadow-[0_6px_0_#881337,0_12px_24px_rgba(244,63,94,0.45)]',
    topBar: 'from-rose-500 via-red-400 to-orange-400',
    glowRgba: 'rgba(244, 63, 94, 0.24)',
    borderHover: 'hover:border-rose-400/60',
    badgeText: 'text-rose-300',
  },
  orange: {
    icon3d:
      'from-orange-400 via-orange-500 to-amber-700 shadow-[0_6px_0_#9a3412,0_12px_24px_rgba(249,115,22,0.45)]',
    topBar: 'from-orange-400 via-amber-400 to-yellow-400',
    glowRgba: 'rgba(249, 115, 22, 0.24)',
    borderHover: 'hover:border-orange-400/60',
    badgeText: 'text-orange-300',
  },
  green: {
    icon3d:
      'from-emerald-400 via-green-500 to-emerald-700 shadow-[0_6px_0_#065f46,0_12px_24px_rgba(16,185,129,0.45)]',
    topBar: 'from-emerald-400 via-teal-400 to-cyan-400',
    glowRgba: 'rgba(16, 185, 129, 0.24)',
    borderHover: 'hover:border-emerald-400/60',
    badgeText: 'text-emerald-300',
  },
  blue: {
    icon3d:
      'from-sky-400 via-blue-500 to-blue-700 shadow-[0_6px_0_#1e3a8a,0_12px_24px_rgba(59,130,246,0.45)]',
    topBar: 'from-sky-400 via-blue-400 to-indigo-400',
    glowRgba: 'rgba(56, 189, 248, 0.24)',
    borderHover: 'hover:border-sky-400/60',
    badgeText: 'text-sky-300',
  },
  yellow: {
    icon3d:
      'from-yellow-300 via-amber-400 to-amber-600 shadow-[0_6px_0_#92400e,0_12px_24px_rgba(245,158,11,0.45)]',
    topBar: 'from-yellow-300 via-amber-400 to-orange-400',
    glowRgba: 'rgba(250, 204, 21, 0.22)',
    borderHover: 'hover:border-amber-400/60',
    badgeText: 'text-amber-300',
  },
  pink: {
    icon3d:
      'from-pink-400 via-pink-500 to-fuchsia-700 shadow-[0_6px_0_#831843,0_12px_24px_rgba(236,72,153,0.45)]',
    topBar: 'from-pink-400 via-fuchsia-400 to-rose-400',
    glowRgba: 'rgba(236, 72, 153, 0.24)',
    borderHover: 'hover:border-pink-400/60',
    badgeText: 'text-pink-300',
  },
  purple: {
    icon3d:
      'from-purple-400 via-violet-500 to-purple-700 shadow-[0_6px_0_#4c1d95,0_12px_24px_rgba(168,85,247,0.45)]',
    topBar: 'from-purple-400 via-fuchsia-400 to-indigo-400',
    glowRgba: 'rgba(168, 85, 247, 0.24)',
    borderHover: 'hover:border-purple-400/60',
    badgeText: 'text-purple-300',
  },
  indigo: {
    icon3d:
      'from-indigo-400 via-indigo-500 to-violet-700 shadow-[0_6px_0_#312e81,0_12px_24px_rgba(99,102,241,0.45)]',
    topBar: 'from-indigo-400 via-violet-400 to-cyan-400',
    glowRgba: 'rgba(99, 102, 241, 0.26)',
    borderHover: 'hover:border-indigo-400/60',
    badgeText: 'text-indigo-300',
  },
  teal: {
    icon3d:
      'from-teal-300 via-cyan-500 to-teal-700 shadow-[0_6px_0_#115e59,0_12px_24px_rgba(20,184,166,0.45)]',
    topBar: 'from-teal-300 via-cyan-400 to-sky-400',
    glowRgba: 'rgba(45, 212, 191, 0.24)',
    borderHover: 'hover:border-teal-400/60',
    badgeText: 'text-teal-300',
  },
  slate: {
    icon3d:
      'from-cyan-400 via-slate-500 to-slate-700 shadow-[0_6px_0_#1e293b,0_12px_24px_rgba(148,163,184,0.35)]',
    topBar: 'from-cyan-400 via-slate-300 to-indigo-400',
    glowRgba: 'rgba(148, 163, 184, 0.22)',
    borderHover: 'hover:border-cyan-300/50',
    badgeText: 'text-cyan-200',
  },
};

const ALL_TOOLS = [
  {
    title: 'Merge PDF',
    href: '/merge-pdf',
    desc: 'Combine multiple PDFs, reorder pages with drag and drop, and insert images or blank pages.',
    theme: 'red',
    icon: Merge,
    category: 'Organize PDF',
  },
  {
    title: 'Split PDF',
    href: '/split-pdf',
    desc: 'Separate one page or extract a custom page range into independent PDF files.',
    theme: 'orange',
    icon: Scissors,
    category: 'Organize PDF',
  },
  {
    title: 'Compress PDF',
    href: '/compress-pdf',
    desc: 'Reduce PDF file size for faster email attachments and portal uploads.',
    theme: 'green',
    icon: Minimize2,
    category: 'Optimize PDF',
  },
  {
    title: 'PDF to Word',
    href: '/pdf-to-word',
    desc: 'Convert PDF documents into editable DOC and DOCX Word files.',
    theme: 'blue',
    icon: FileText,
    category: 'Convert PDF',
  },
  {
    title: 'PDF to PowerPoint',
    href: '/pdf-to-powerpoint',
    desc: 'Turn PDF pages into editable PPT and PPTX presentation slides.',
    theme: 'orange',
    icon: Presentation,
    category: 'Convert PDF',
  },
  {
    title: 'PDF to Excel',
    href: '/pdf-to-excel',
    desc: 'Extract tables and structured data from PDFs into Excel spreadsheets.',
    theme: 'green',
    icon: FileSpreadsheet,
    category: 'Convert PDF',
  },
  {
    title: 'Word to PDF',
    href: '/word-to-pdf',
    desc: 'Convert DOC and DOCX files into clean, shareable PDF documents.',
    theme: 'blue',
    icon: FileText,
    category: 'Convert PDF',
  },
  {
    title: 'PowerPoint to PDF',
    href: '/powerpoint-to-pdf',
    desc: 'Save PPT and PPTX slide decks as easy-to-view PDF files.',
    theme: 'orange',
    icon: Presentation,
    category: 'Convert PDF',
  },
  {
    title: 'Exam & Form Kit',
    href: '/exam-form-kit',
    desc: 'UPSC, SSC, GATE, Passport & PAN photo/sign resizer, self-attested stamp & target-KB PDF.',
    theme: 'red',
    badge: 'New!',
    icon: FileDigit,
    category: 'Workflows',
  },
  {
    title: 'Excel to PDF',
    href: '/excel-to-pdf',
    desc: 'Convert XLS and XLSX spreadsheets into print-ready PDF documents.',
    theme: 'green',
    icon: FileSpreadsheet,
    category: 'Convert PDF',
  },
  {
    title: 'Edit PDF',
    href: '/edit-pdf',
    desc: 'Add text, images, shapes, or freehand annotations right inside your browser.',
    theme: 'red',
    icon: PenTool,
    category: 'Edit PDF',
  },
  {
    title: 'PDF to JPG',
    href: '/pdf-to-jpg',
    desc: 'Export PDF pages into JPG/PNG images quickly for sharing or slides.',
    theme: 'yellow',
    icon: ImageIcon,
    category: 'Convert PDF',
  },
  {
    title: 'JPG to PDF',
    href: '/jpg-to-pdf',
    desc: 'Convert JPG and PNG images to PDF with custom orientation and margins.',
    theme: 'yellow',
    icon: ImageIcon,
    category: 'Convert PDF',
  },
  {
    title: 'Sign PDF',
    href: '/sign-pdf',
    desc: 'Draw, type, or upload your signature and place it anywhere on a PDF page.',
    theme: 'blue',
    icon: FileSignature,
    category: 'PDF Security',
  },
  {
    title: 'Watermark',
    href: '/watermark',
    desc: 'Stamp custom text or image watermarks with adjustable opacity and position.',
    theme: 'pink',
    icon: Type,
    category: 'Edit PDF',
  },
  {
    title: 'Rotate PDF',
    href: '/rotate-pdf',
    desc: 'Rotate individual or multiple PDF pages to the correct orientation.',
    theme: 'purple',
    icon: RotateCw,
    category: 'Organize PDF',
  },
  {
    title: 'HTML to PDF',
    href: '/html-to-pdf',
    desc: 'Convert web page URLs or raw HTML code directly into PDF documents.',
    theme: 'blue',
    icon: Globe,
    category: 'Convert PDF',
  },
  {
    title: 'Unlock PDF',
    href: '/unlock-pdf',
    desc: 'Remove known password protection from your encrypted PDF files.',
    theme: 'slate',
    icon: Unlock,
    category: 'PDF Security',
  },
  {
    title: 'Protect PDF',
    href: '/protect-pdf',
    desc: 'Encrypt PDF files with a password to prevent unauthorized viewing.',
    theme: 'indigo',
    icon: Lock,
    category: 'PDF Security',
  },
  {
    title: 'Organize PDF',
    href: '/organize-pdf',
    desc: 'Reorder, delete, or arrange pages inside your PDF document visually.',
    theme: 'orange',
    icon: Layers,
    category: 'Organize PDF',
  },
  {
    title: 'PDF to PDF/A',
    href: '/pdf-to-pdfa',
    desc: 'Transform standard PDFs into ISO-compliant PDF/A files for long-term archiving.',
    theme: 'teal',
    icon: FileDigit,
    category: 'Convert PDF',
  },
  {
    title: 'Repair PDF',
    href: '/repair-pdf',
    desc: 'Attempt to recover data and fix structure errors in damaged PDF files.',
    theme: 'green',
    icon: Wrench,
    category: 'Optimize PDF',
  },
  {
    title: 'Page numbers',
    href: '/page-numbers',
    desc: 'Add page numbers to PDFs with custom position, format, and font styling.',
    theme: 'red',
    icon: ListOrdered,
    category: 'Edit PDF',
  },
  {
    title: 'Scan to PDF',
    href: '/scan-to-pdf',
    desc: 'Turn scanned document photos into PDFs with browser-based Tesseract OCR.',
    theme: 'orange',
    icon: Scan,
    category: 'Workflows',
  },
  {
    title: 'OCR PDF',
    href: '/ocr-pdf',
    desc: 'Extract selectable text from scanned PDF documents into TXT or other formats.',
    theme: 'blue',
    icon: ScanText,
    category: 'Optimize PDF',
  },
  {
    title: 'Compare PDF',
    href: '/compare-pdf',
    desc: 'Compare two PDF versions to spot edits, additions, and content changes.',
    theme: 'indigo',
    icon: SplitSquareHorizontal,
    category: 'Workflows',
  },
  {
    title: 'Redact PDF',
    href: '/redact-pdf',
    desc: 'Remove sensitive personal details and private sections before sharing PDFs.',
    theme: 'slate',
    icon: Shield,
    category: 'PDF Security',
  },
  {
    title: 'Crop PDF',
    href: '/crop-pdf',
    desc: 'Trim unwanted margins or focus on specific areas of your PDF pages.',
    theme: 'pink',
    icon: Crop,
    category: 'Edit PDF',
  },
  {
    title: 'PDF Forms',
    href: '/pdf-forms',
    desc: 'Fill out PDF forms and add text fields or annotations inside your browser.',
    theme: 'purple',
    icon: FormInput,
    category: 'Workflows',
  },
  {
    title: 'AI Summarizer',
    href: '/ai-summarizer',
    desc: 'Generate concise bullet or paragraph summaries from long PDF documents.',
    theme: 'indigo',
    badge: 'New!',
    icon: MessageSquare,
    category: 'PDF Intelligence',
  },
  {
    title: 'Translate PDF',
    href: '/translate-pdf',
    desc: 'Translate PDF content across multiple languages using AI processing.',
    theme: 'blue',
    badge: 'New!',
    icon: Languages,
    category: 'PDF Intelligence',
  },
  {
    title: 'PDF to Markdown',
    href: '/pdf-to-markdown',
    desc: 'Convert PDFs into clean Markdown text ready for notes, docs, and LLMs.',
    theme: 'teal',
    badge: 'New!',
    icon: FileCode2,
    category: 'Convert PDF',
  },
  {
    title: 'Background Remover',
    href: '/background-remover',
    desc: 'Remove image backgrounds locally via AI WebAssembly with custom colors.',
    theme: 'pink',
    badge: 'New!',
    icon: Eraser,
    category: 'PDF Intelligence',
  },
];

const TABS = [
  'All',
  'Workflows',
  'Organize PDF',
  'Optimize PDF',
  'Convert PDF',
  'Edit PDF',
  'PDF Security',
  'PDF Intelligence',
];

const FEATURED_WORKFLOWS = [
  {
    title: 'AI PDF Summarizer',
    href: '/ai-summarizer',
    desc: 'Turn dense research papers, notes, or reports into quick bullet-point summaries and export them as PDF, DOCX, or PPTX.',
    cta: 'Summarize a PDF',
    icon3d:
      'from-indigo-400 via-violet-500 to-purple-700 shadow-[0_6px_0_#3b0764,0_12px_25px_rgba(139,92,246,0.5)]',
    glowRgba: 'rgba(139, 92, 246, 0.28)',
    borderHover: 'hover:border-violet-400/60',
    icon: Sparkles,
  },
  {
    title: 'Browser AI Background Remover',
    href: '/background-remover',
    desc: 'Run AI background removal locally via WebAssembly inside your browser—your photos never leave your device.',
    cta: 'Remove Background',
    icon3d:
      'from-pink-400 via-rose-500 to-fuchsia-700 shadow-[0_6px_0_#831843,0_12px_25px_rgba(236,72,153,0.5)]',
    glowRgba: 'rgba(236, 72, 153, 0.28)',
    borderHover: 'hover:border-pink-400/60',
    icon: Eraser,
  },
  {
    title: 'PDF to Markdown for Notes & LLMs',
    href: '/pdf-to-markdown',
    desc: 'Extract clean Markdown formatting from PDFs so content pastes smoothly into Notion, Obsidian, GitHub, or AI prompts.',
    cta: 'Convert to Markdown',
    icon3d:
      'from-cyan-400 via-teal-500 to-emerald-700 shadow-[0_6px_0_#064e3b,0_12px_25px_rgba(20,184,166,0.5)]',
    glowRgba: 'rgba(20, 184, 166, 0.28)',
    borderHover: 'hover:border-teal-400/60',
    icon: FileCode2,
  },
];

const FAQS = [
  {
    q: 'Are MasterPdf tools free to use?',
    a: `Yes. All ${ALL_TOOLS.length} PDF, image, OCR, and AI utilities on MasterPdf are free to use directly from your web browser without subscription paywalls.`,
  },
  {
    q: 'Are my files processed in the browser or on a server?',
    a: 'MasterPdf uses a hybrid approach. Tools like Split, Rotate, Organize, Crop, Edit, Sign, Watermark, Page Numbers, PDF Forms, Scan to PDF (with Tesseract.js OCR), and Background Remover run directly inside your browser. Heavy conversions (Word, Excel, PowerPoint, PDF/A), compression, OCR PDF, password encryption, and AI features use temporary cloud storage and serverless APIs to process documents accurately.',
  },
  {
    q: 'What is the maximum file size supported?',
    a: 'Cloud-assisted tools accept uploads up to 100 MB per file. Browser-based tools run locally and depend on your device memory.',
  },
  {
    q: 'Do I need to install any software or app?',
    a: 'No installation is needed. MasterPdf works directly in modern desktop and mobile browsers on Windows, macOS, Linux, Android, and iOS.',
  },
  {
    q: 'How can I merge or convert scanned PDFs?',
    a: 'Use Scan to PDF for camera or image scans with local browser OCR, or use OCR PDF to extract text from already-scanned PDF documents.',
  },
];

const HOME_SCHEMA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      name: 'MasterPdf',
      url: `${SITE_URL}/`,
      description:
        'Free online PDF, OCR, and AI document tools including merge, split, compress, Office conversion, editing, signing, translation, and summarization.',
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

/* Interactive 3D Mouse-Tilt Card Wrapper */
function TiltCard({
  href,
  children,
  glowRgba = 'rgba(244,63,94,0.22)',
  className = '',
  style = {},
}) {
  const cardRef = useRef(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const handleMouseMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const px = x / rect.width;
    const py = y / rect.height;
    const ry = (px - 0.5) * 16; // horizontal tilt
    const rx = (0.5 - py) * 16; // vertical tilt
    setTilt({ rx, ry, gx: px * 100, gy: py * 100, active: true });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  };

  const innerStyle = {
    transform: tilt.active
      ? `perspective(950px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateY(-6px) scale3d(1.02,1.02,1.02)`
      : 'perspective(950px) rotateX(0deg) rotateY(0deg) translateY(0px) scale3d(1,1,1)',
    transformStyle: 'preserve-3d',
    transition: tilt.active
      ? 'transform 0.08s ease-out, box-shadow 0.2s ease'
      : 'transform 0.5s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.4s ease',
  };

  const content = (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ ...style, ...innerStyle }}
      className={`tilt-card-3d relative h-full ${className}`}
    >
      {/* Dynamic Cursor Spotlight Glare */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-300"
        style={{
          opacity: tilt.active ? 1 : 0,
          background: `radial-gradient(280px circle at ${tilt.gx}% ${tilt.gy}%, ${glowRgba}, transparent 70%)`,
        }}
      />
      {children}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block h-full group focus:outline-none">
        {content}
      </Link>
    );
  }
  return <div className="h-full group">{content}</div>;
}

export default function Home() {
  const [activeTab, setActiveTab] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [openFaq, setOpenFaq] = useState(0);
  const searchInputRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape' && document.activeElement === searchInputRef.current) {
        setSearchQuery('');
        searchInputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const tabCounts = useMemo(() => {
    const counts = { All: ALL_TOOLS.length };
    ALL_TOOLS.forEach((tool) => {
      counts[tool.category] = (counts[tool.category] || 0) + 1;
    });
    return counts;
  }, []);

  const filteredTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_TOOLS.filter((tool) => {
      const matchesTab = activeTab === 'All' || tool.category === activeTab;
      if (!matchesTab) return false;
      if (!q) return true;
      return (
        tool.title.toLowerCase().includes(q) ||
        tool.desc.toLowerCase().includes(q) ||
        tool.category.toLowerCase().includes(q)
      );
    });
  }, [activeTab, searchQuery]);

  return (
    <div className="min-h-screen bg-[#060918] text-slate-100 font-sans flex flex-col relative overflow-x-clip selection:bg-rose-500 selection:text-white">
      <Head>
        <title>MasterPdf — Free Online PDF Tools, AI Summarizer & OCR</title>
        <meta
          name="description"
          content="Merge, split, compress, convert, edit, sign, OCR, and summarize PDFs online for free with MasterPdf. Fast browser-side and cloud PDF tools in one place."
        />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href={`${SITE_URL}/`} />
        <meta
          property="og:title"
          content="MasterPdf — Free Online PDF Tools, AI Summarizer & OCR"
        />
        <meta
          property="og:description"
          content={`${ALL_TOOLS.length} free PDF, Office conversion, OCR, background removal, and AI document tools in one fast web platform.`}
        />
        <meta property="og:url" content={`${SITE_URL}/`} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="MasterPdf" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta
          name="twitter:title"
          content="MasterPdf — Free Online PDF Tools, AI Summarizer & OCR"
        />
        <meta
          name="twitter:description"
          content="Merge, split, compress, convert, sign, and summarize PDFs online for free with MasterPdf."
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(HOME_SCHEMA) }}
        />
      </Head>

      {/* Rich 3D Cosmic Background: Deep Gradient + Perspective Grid + Floating 3D Orbs */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        {/* Base Cosmic Indigo-Violet Gradient */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 80% 55% at 50% -10%, rgba(99, 102, 241, 0.28), transparent 70%), radial-gradient(ellipse 65% 50% at 85% 25%, rgba(236, 72, 153, 0.18), transparent 70%), radial-gradient(ellipse 65% 50% at 15% 65%, rgba(6, 182, 212, 0.16), transparent 70%), linear-gradient(180deg, #060918 0%, #0B102B 45%, #120D2E 100%)',
          }}
        />

        {/* 3D Perspective Glowing Horizon Grid */}
        <div className="cyber-grid-3d absolute inset-x-0 top-0 h-[560px] opacity-35" />

        {/* Animated Neon Aurora Blobs */}
        <div className="animate-blob-slow absolute -top-24 left-[12%] w-[440px] h-[440px] rounded-full bg-indigo-600/25 blur-[120px]" />
        <div className="animate-blob-reverse absolute top-40 right-[8%] w-[400px] h-[400px] rounded-full bg-rose-600/20 blur-[120px]" />
        <div className="animate-blob-slow absolute bottom-10 left-[28%] w-[380px] h-[380px] rounded-full bg-cyan-500/15 blur-[130px]" />

        {/* Floating 3D Glass Spheres */}
        <div className="hidden lg:block animate-float-3d absolute top-36 left-[6%] w-16 h-16 rounded-full bg-gradient-to-br from-rose-400/70 via-fuchsia-600/40 to-indigo-950/80 border border-white/25 shadow-[inset_-6px_-8px_16px_rgba(0,0,0,0.6),0_20px_40px_rgba(244,63,94,0.35)]" />
        <div className="hidden lg:block animate-float-3d-delayed absolute top-52 right-[7%] w-20 h-20 rounded-2xl rotate-12 bg-gradient-to-br from-cyan-300/60 via-blue-600/35 to-indigo-950/80 border border-white/25 shadow-[inset_-6px_-8px_16px_rgba(0,0,0,0.6),0_25px_50px_rgba(6,182,212,0.3)]" />
      </div>

      <Navbar />

      <main className="flex-grow max-w-[1400px] w-full mx-auto px-4 sm:px-6 pt-28 pb-24">
        {/* 3D Hero Section */}
        <header className="text-center mb-11 animate-fade-up">
          <div className="inline-flex items-center gap-2.5 bg-gradient-to-r from-indigo-950/90 via-slate-900/90 to-rose-950/90 backdrop-blur-xl border border-indigo-400/35 px-4 py-1.5 rounded-full text-xs font-bold text-indigo-100 shadow-[0_6px_20px_rgba(99,102,241,0.3),inset_0_1px_0_rgba(255,255,255,0.2)] mb-6">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500 shadow-[0_0_10px_#f43f5e]" />
            </span>
            <Sparkles size={14} className="text-amber-300" />
            <span>{ALL_TOOLS.length} Free PDF, OCR & AI Tools — Next-Gen 3D Workspace</span>
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-[60px] font-black text-white mb-5 tracking-tight leading-[1.1] max-w-4xl mx-auto drop-shadow-[0_6px_24px_rgba(0,0,0,0.6)]">
            Every PDF Tool You Need,{' '}
            <span className="bg-gradient-to-r from-rose-400 via-amber-300 to-cyan-300 bg-clip-text text-transparent animate-gradient-x">
              in One Fast Web App
            </span>
          </h1>

          <p className="text-base sm:text-lg text-indigo-100/80 max-w-2xl mx-auto leading-relaxed mb-8">
            Merge, split, compress, convert Office files, sign documents, extract text with OCR,
            and summarize long PDFs with AI—free and directly inside your browser.
          </p>

          {/* 3D Glass Trust Badges */}
          <div className="flex flex-wrap items-center justify-center gap-3 text-xs sm:text-sm font-semibold text-indigo-100">
            <span className="inline-flex items-center gap-2 bg-[#111938]/85 backdrop-blur-md border border-emerald-400/30 px-4 py-2 rounded-xl shadow-[0_5px_0_#070c22,0_10px_20px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.14)]">
              <CheckCircle2 size={16} className="text-emerald-400" /> 100% Free Forever
            </span>
            <span className="inline-flex items-center gap-2 bg-[#111938]/85 backdrop-blur-md border border-cyan-400/30 px-4 py-2 rounded-xl shadow-[0_5px_0_#070c22,0_10px_20px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.14)]">
              <Cpu size={16} className="text-cyan-400" /> Local Browser Privacy
            </span>
            <span className="inline-flex items-center gap-2 bg-[#111938]/85 backdrop-blur-md border border-fuchsia-400/30 px-4 py-2 rounded-xl shadow-[0_5px_0_#070c22,0_10px_20px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.14)]">
              <Cloud size={16} className="text-fuchsia-400" /> Up to 100 MB Uploads
            </span>
          </div>
        </header>

        {/* 3D Glowing Search Bar */}
        <div
          className="max-w-xl mx-auto mb-8 relative group animate-fade-up"
          style={{ animationDelay: '80ms' }}
        >
          <div className="absolute -inset-0.5 rounded-2xl bg-gradient-to-r from-rose-500 via-violet-500 to-cyan-400 opacity-50 group-focus-within:opacity-100 blur-md transition duration-300 pointer-events-none" />
          <div className="relative flex items-center bg-[#0F1634]/95 backdrop-blur-xl border border-indigo-400/35 group-focus-within:border-cyan-300/80 rounded-2xl shadow-[0_8px_0_#050817,0_18px_35px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.15)] transition-all">
            <Search
              size={20}
              className="text-indigo-300 group-focus-within:text-cyan-300 ml-4 transition-colors shrink-0"
            />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tools (e.g., merge, excel, exam kit, summary, ocr)..."
              aria-label="Search PDF tools"
              className="w-full bg-transparent py-4 px-3.5 text-sm sm:text-[15px] text-white placeholder:text-indigo-200/50 outline-none"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="mr-3 p-1.5 rounded-lg text-indigo-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X size={16} />
              </button>
            ) : (
              <kbd className="hidden sm:inline-flex items-center mr-3.5 px-2.5 py-1 text-[11px] font-bold text-cyan-200 bg-indigo-950/90 border border-indigo-400/35 rounded-lg shadow-inner">
                /
              </kbd>
            )}
          </div>
        </div>

        {/* 3D Tactile Category Filter Tabs */}
        <nav
          aria-label="Tool categories"
          className="flex flex-wrap justify-center gap-2.5 mb-12 animate-fade-up"
          style={{ animationDelay: '140ms' }}
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all duration-200 cursor-pointer active:translate-y-0.5 ${
                  isActive
                    ? 'bg-gradient-to-r from-rose-500 via-fuchsia-600 to-indigo-600 text-white border border-white/30 shadow-[0_5px_0_#4c1d95,0_10px_25px_rgba(236,72,153,0.45),inset_0_1px_0_rgba(255,255,255,0.4)] -translate-y-0.5'
                    : 'bg-[#121A3B]/90 text-indigo-100/85 hover:text-white border border-indigo-400/25 hover:border-cyan-400/50 shadow-[0_4px_0_#070b1e,0_8px_18px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.1)] hover:-translate-y-0.5'
                }`}
              >
                <span>{tab}</span>
                <span
                  className={`text-[11px] px-1.5 py-0.5 rounded-md font-extrabold ${
                    isActive
                      ? 'bg-black/25 text-white'
                      : 'bg-indigo-950/90 text-cyan-300 border border-indigo-400/20'
                  }`}
                >
                  {tabCounts[tab] || 0}
                </span>
              </button>
            );
          })}
        </nav>

        {/* All Tools 3D Grid */}
        <section aria-labelledby="tools-heading" className="mb-24">
          <h2 id="tools-heading" className="sr-only">
            All PDF and AI Tools
          </h2>

          {filteredTools.length === 0 ? (
            <div className="bg-gradient-to-br from-[#141D42]/95 to-[#0B1029]/95 backdrop-blur-xl border border-indigo-400/30 rounded-3xl p-12 text-center shadow-[0_14px_0_#050816,0_25px_50px_rgba(0,0,0,0.65)] max-w-lg mx-auto animate-fade-up">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-rose-500 to-fuchsia-600 text-white flex items-center justify-center mx-auto mb-4 shadow-[0_6px_0_#881337,0_12px_24px_rgba(244,63,94,0.45)]">
                <Search size={28} />
              </div>
              <p className="text-white font-extrabold text-lg mb-1">
                No tools matched “{searchQuery}”
              </p>
              <p className="text-indigo-200/70 text-sm mb-6">
                Try searching by file format like Word, JPG, Excel, or OCR.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveTab('All');
                }}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold bg-gradient-to-r from-rose-500 to-orange-500 text-white shadow-[0_5px_0_#9f1239,0_10px_24px_rgba(244,63,94,0.45)] hover:brightness-110 active:translate-y-0.5 transition cursor-pointer"
              >
                Show all {ALL_TOOLS.length} tools
              </button>
            </div>
          ) : (
            <div
              key={`${activeTab}-${searchQuery}`}
              className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 xl:gap-6"
            >
              {filteredTools.map((tool, index) => {
                const ToolIcon = tool.icon;
                const theme = THEME_STYLES[tool.theme] || THEME_STYLES.indigo;
                return (
                  <TiltCard
                    key={tool.href}
                    href={tool.href}
                    glowRgba={theme.glowRgba}
                    style={{ animationDelay: `${Math.min(index * 25, 320)}ms` }}
                    className={`animate-card-in bg-gradient-to-br from-[#16204A]/90 via-[#101737]/95 to-[#0B1028]/95 backdrop-blur-xl p-6 rounded-2xl border border-indigo-300/20 ${theme.borderHover} shadow-[0_10px_0_#050817,0_20px_40px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.16)] flex flex-col justify-between overflow-hidden`}
                  >
                    {/* Neon Top Bar */}
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${theme.topBar} opacity-75 group-hover:opacity-100 transition-opacity`}
                    />

                    <div style={{ transform: 'translateZ(24px)' }}>
                      <div className="flex items-start justify-between gap-2 mb-5">
                        {/* 3D Extruded Glossy Icon Cube */}
                        <div
                          style={{ transform: 'translateZ(36px)' }}
                          className={`w-13 h-13 p-3 rounded-2xl bg-gradient-to-br text-white border border-white/25 flex items-center justify-center transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 ${theme.icon3d}`}
                        >
                          <ToolIcon size={25} strokeWidth={2} />
                        </div>

                        {tool.badge && (
                          <span className="inline-flex items-center gap-1 bg-gradient-to-r from-amber-400 via-rose-500 to-fuchsia-600 text-white text-[11px] font-extrabold px-2.5 py-1 rounded-full shadow-[0_0_16px_rgba(244,63,94,0.6)] border border-white/30">
                            <Sparkles size={11} />
                            {tool.badge}
                          </span>
                        )}
                      </div>

                      <h3 className="text-[18px] font-extrabold text-white mb-2 group-hover:text-cyan-300 transition-colors flex items-center justify-between gap-2">
                        <span>{tool.title}</span>
                        <ArrowRight
                          size={17}
                          className="text-cyan-300 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300 shrink-0"
                        />
                      </h3>

                      <p className="text-[13px] text-indigo-100/70 group-hover:text-indigo-50/90 leading-relaxed transition-colors">
                        {tool.desc}
                      </p>
                    </div>

                    <div
                      style={{ transform: 'translateZ(18px)' }}
                      className="mt-5 pt-3.5 border-t border-indigo-400/15 flex items-center justify-between"
                    >
                      <span
                        className={`text-[11px] font-bold uppercase tracking-wider ${theme.badgeText}`}
                      >
                        {tool.category}
                      </span>
                      <span className="text-xs font-bold text-indigo-200/70 group-hover:text-white transition-colors">
                        Launch →
                      </span>
                    </div>
                  </TiltCard>
                );
              })}
            </div>
          )}
        </section>

        {/* How MasterPdf Processes Files (3D Depth Architecture Cards) */}
        <section className="mb-24">
          <div className="text-center mb-11">
            <span className="inline-block text-xs font-extrabold uppercase tracking-widest text-cyan-300 bg-cyan-500/15 border border-cyan-400/35 px-3.5 py-1 rounded-full mb-3 shadow-[0_0_18px_rgba(6,182,212,0.25)]">
              Smart Hybrid Engine
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-white mb-3 tracking-tight">
              How MasterPdf Keeps Workflows Fast & Practical
            </h2>
            <p className="text-sm sm:text-base text-indigo-200/75 max-w-2xl mx-auto">
              Instead of routing every task through heavy servers, MasterPdf combines browser-side
              processing with targeted cloud APIs where accuracy matters.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <TiltCard
              glowRgba="rgba(16, 185, 129, 0.25)"
              className="bg-gradient-to-br from-[#122645]/95 via-[#0E1938]/95 to-[#091026]/95 p-7 rounded-3xl border border-emerald-400/25 hover:border-emerald-400/60 shadow-[0_12px_0_#050817,0_24px_45px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.15)]"
            >
              <div style={{ transform: 'translateZ(26px)' }}>
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-white border border-white/25 flex items-center justify-center mb-5 shadow-[0_6px_0_#065f46,0_14px_26px_rgba(16,185,129,0.45)] group-hover:scale-110 transition-transform duration-300">
                  <Cpu size={26} />
                </div>
                <h3 className="text-xl font-extrabold text-white mb-2.5">
                  Local Browser Processing
                </h3>
                <p className="text-sm text-indigo-100/75 leading-relaxed">
                  Everyday tools like Split, Rotate, Organize, Crop, Edit, Sign, Watermark, Page
                  Numbers, PDF Forms, Scan to PDF (Tesseract.js), and Background Remover run
                  directly on your device.
                </p>
              </div>
            </TiltCard>

            <TiltCard
              glowRgba="rgba(56, 189, 248, 0.25)"
              className="bg-gradient-to-br from-[#14234E]/95 via-[#0E183A]/95 to-[#091026]/95 p-7 rounded-3xl border border-sky-400/25 hover:border-sky-400/60 shadow-[0_12px_0_#050817,0_24px_45px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.15)]"
            >
              <div style={{ transform: 'translateZ(26px)' }}>
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-600 text-white border border-white/25 flex items-center justify-center mb-5 shadow-[0_6px_0_#1e3a8a,0_14px_26px_rgba(59,130,246,0.45)] group-hover:scale-110 transition-transform duration-300">
                  <Cloud size={26} />
                </div>
                <h3 className="text-xl font-extrabold text-white mb-2.5">
                  High-Fidelity Conversions
                </h3>
                <p className="text-sm text-indigo-100/75 leading-relaxed">
                  Complex Office conversions (Word, Excel, PowerPoint, PDF/A), PDF compression, OCR
                  extraction, and encryption use serverless APIs with temporary cloud transfers up
                  to 100 MB.
                </p>
              </div>
            </TiltCard>

            <TiltCard
              glowRgba="rgba(244, 63, 94, 0.25)"
              className="bg-gradient-to-br from-[#281645]/95 via-[#171238]/95 to-[#0B0E26]/95 p-7 rounded-3xl border border-rose-400/25 hover:border-rose-400/60 shadow-[0_12px_0_#050817,0_24px_45px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.15)]"
            >
              <div style={{ transform: 'translateZ(26px)' }}>
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-rose-500 to-fuchsia-600 text-white border border-white/25 flex items-center justify-center mb-5 shadow-[0_6px_0_#881337,0_14px_26px_rgba(244,63,94,0.45)] group-hover:scale-110 transition-transform duration-300">
                  <ShieldCheck size={26} />
                </div>
                <h3 className="text-xl font-extrabold text-white mb-2.5">
                  Clean, No-Paywall Access
                </h3>
                <p className="text-sm text-indigo-100/75 leading-relaxed">
                  Open any utility directly in your browser without forced desktop installs, popup
                  clutter, or locked daily conversion counters.
                </p>
              </div>
            </TiltCard>
          </div>
        </section>

        {/* Featured AI & Productivity Showcase (3D Holographic Panel) */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#1D1148] via-[#131943] to-[#0B2340] border border-indigo-400/35 rounded-3xl p-7 sm:p-11 shadow-[0_16px_0_#050716,0_30px_65px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.2)] mb-24">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 -right-24 w-80 h-80 rounded-full bg-fuchsia-500/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 -left-24 w-80 h-80 rounded-full bg-cyan-500/25 blur-3xl"
          />

          <div className="relative flex flex-col md:flex-row md:items-end md:justify-between gap-5 mb-10">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300 bg-amber-400/15 border border-amber-400/35 px-3.5 py-1 rounded-full mb-3">
                <Sparkles size={13} /> Powered by AI & WebAssembly
              </span>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-white tracking-tight mb-2">
                Standout AI & Document Workflows
              </h2>
              <p className="text-sm sm:text-base text-indigo-100/75 max-w-xl">
                Built for students, developers, and teams who work with PDFs every day.
              </p>
            </div>
            <Link
              href="/services"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-extrabold bg-gradient-to-r from-cyan-400 via-sky-500 to-indigo-500 text-slate-950 hover:brightness-110 shadow-[0_5px_0_#1e3a8a,0_12px_26px_rgba(56,189,248,0.45)] active:translate-y-0.5 transition-all shrink-0"
            >
              Explore all services <ArrowRight size={16} />
            </Link>
          </div>

          <div className="relative grid grid-cols-1 md:grid-cols-3 gap-6">
            {FEATURED_WORKFLOWS.map((item) => {
              const Icon = item.icon;
              return (
                <TiltCard
                  key={item.href}
                  href={item.href}
                  glowRgba={item.glowRgba}
                  className={`bg-[#0B102A]/75 backdrop-blur-xl border border-white/15 ${item.borderHover} rounded-2xl p-6 flex flex-col justify-between shadow-[0_10px_0_#050716,0_18px_35px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.16)]`}
                >
                  <div style={{ transform: 'translateZ(26px)' }}>
                    <div
                      className={`w-12 h-12 rounded-2xl bg-gradient-to-br text-white border border-white/25 flex items-center justify-center mb-5 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 ${item.icon3d}`}
                    >
                      <Icon size={23} />
                    </div>
                    <h3 className="font-extrabold text-white text-lg mb-2">{item.title}</h3>
                    <p className="text-sm text-indigo-100/75 leading-relaxed mb-5">{item.desc}</p>
                  </div>
                  <span
                    style={{ transform: 'translateZ(20px)' }}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-cyan-300 group-hover:text-amber-300 transition-colors"
                  >
                    {item.cta}
                    <ArrowRight
                      size={15}
                      className="transition-transform duration-200 group-hover:translate-x-1"
                    />
                  </span>
                </TiltCard>
              );
            })}
          </div>

          <div className="relative mt-9 pt-6 border-t border-white/15 flex flex-wrap items-center justify-between gap-4">
            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-xs sm:text-sm text-indigo-100/85 font-medium">
              <li className="flex items-center gap-1.5">
                <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                {ALL_TOOLS.length} Integrated Utilities
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                Works on Desktop & Mobile Browsers
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                Up to 100 MB Cloud Uploads
              </li>
            </ul>
            <Link
              href="/about"
              className="text-sm font-bold text-cyan-300 hover:text-white transition inline-flex items-center gap-1"
            >
              About MasterPdf <ArrowRight size={14} />
            </Link>
          </div>
        </section>

        {/* Frequently Asked Questions (3D Dark Accordion) */}
        <section className="max-w-3xl mx-auto">
          <div className="text-center mb-9">
            <h2 className="text-2xl sm:text-3xl font-black text-white mb-2 tracking-tight">
              Frequently Asked Questions
            </h2>
            <p className="text-sm text-indigo-200/70">
              Quick answers about privacy, file limits, and browser processing.
            </p>
          </div>

          <div className="space-y-3.5">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  className={`rounded-2xl border backdrop-blur-xl transition-all duration-300 ${
                    isOpen
                      ? 'bg-gradient-to-br from-[#192352]/95 to-[#111738]/95 border-cyan-400/50 shadow-[0_8px_0_#050817,0_16px_30px_rgba(6,182,212,0.18),inset_0_1px_0_rgba(255,255,255,0.18)]'
                      : 'bg-[#101736]/85 border-indigo-400/20 hover:border-indigo-300/45 shadow-[0_6px_0_#050817,0_12px_22px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.1)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                    className="w-full p-5 text-left font-bold text-white cursor-pointer flex items-center justify-between gap-4"
                  >
                    <span className={isOpen ? 'text-cyan-300 transition-colors' : ''}>
                      {item.q}
                    </span>
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-all duration-300 ${
                        isOpen
                          ? 'bg-gradient-to-br from-rose-500 to-fuchsia-600 text-white rotate-180 shadow-[0_0_14px_rgba(244,63,94,0.5)]'
                          : 'bg-indigo-950/90 text-indigo-300 border border-indigo-400/25'
                      }`}
                    >
                      <ChevronDown size={18} />
                    </span>
                  </button>

                  <div
                    className={`grid transition-all duration-300 ease-in-out ${
                      isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <p className="px-5 pb-5 text-sm text-indigo-100/80 leading-relaxed">
                        {item.a}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <Footer />

      <style jsx global>{`
        @keyframes fadeUp3D {
          from {
            opacity: 0;
            transform: perspective(900px) translateY(24px) rotateX(8deg);
          }
          to {
            opacity: 1;
            transform: perspective(900px) translateY(0) rotateX(0deg);
          }
        }

        @keyframes blobFloat {
          0%, 100% {
            transform: translate(0px, 0px) scale(1);
          }
          33% {
            transform: translate(32px, -26px) scale(1.08);
          }
          66% {
            transform: translate(-22px, 26px) scale(0.94);
          }
        }

        @keyframes float3D {
          0%, 100% {
            transform: translateY(0px) rotate(0deg);
          }
          50% {
            transform: translateY(-20px) rotate(12deg);
          }
        }

        @keyframes gradientShift {
          0%, 100% {
            background-position: 0% 50%;
          }
          50% {
            background-position: 100% 50%;
          }
        }

        @keyframes gridMove {
          from {
            background-position: 0 0, 0 0;
          }
          to {
            background-position: 0 48px, 0 48px;
          }
        }

        .cyber-grid-3d {
          background-image:
            linear-gradient(to right, rgba(99, 102, 241, 0.25) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(56, 189, 248, 0.25) 1px, transparent 1px);
          background-size: 48px 48px;
          transform: perspective(500px) rotateX(62deg) scale(1.6);
          transform-origin: top center;
          mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.9) 0%, transparent 85%);
          -webkit-mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.9) 0%, transparent 85%);
          animation: gridMove 4s linear infinite;
        }

        .tilt-card-3d {
          will-change: transform;
        }

        .animate-fade-up {
          animation: fadeUp3D 0.65s cubic-bezier(0.16, 1, 0.3, 1) both;
        }

        .animate-card-in {
          animation: fadeUp3D 0.55s cubic-bezier(0.16, 1, 0.3, 1) both;
        }

        .animate-blob-slow {
          animation: blobFloat 18s ease-in-out infinite;
        }

        .animate-blob-reverse {
          animation: blobFloat 22s ease-in-out infinite reverse;
        }

        .animate-float-3d {
          animation: float3D 7s ease-in-out infinite;
        }

        .animate-float-3d-delayed {
          animation: float3D 9s ease-in-out 1.5s infinite;
        }

        .animate-gradient-x {
          background-size: 220% 220%;
          animation: gradientShift 5s ease infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .animate-fade-up,
          .animate-card-in,
          .animate-blob-slow,
          .animate-blob-reverse,
          .animate-float-3d,
          .animate-float-3d-delayed,
          .animate-gradient-x,
          .cyber-grid-3d {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}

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
    iconWrap: 'bg-rose-50 text-rose-600 ring-rose-200/70 group-hover:bg-rose-600 group-hover:text-white',
    topBar: 'from-rose-500 to-red-500',
    hoverBorder: 'hover:border-rose-200 hover:shadow-rose-500/10',
  },
  orange: {
    iconWrap: 'bg-orange-50 text-orange-600 ring-orange-200/70 group-hover:bg-orange-500 group-hover:text-white',
    topBar: 'from-orange-400 to-amber-500',
    hoverBorder: 'hover:border-orange-200 hover:shadow-orange-500/10',
  },
  green: {
    iconWrap: 'bg-emerald-50 text-emerald-600 ring-emerald-200/70 group-hover:bg-emerald-600 group-hover:text-white',
    topBar: 'from-emerald-400 to-green-600',
    hoverBorder: 'hover:border-emerald-200 hover:shadow-emerald-500/10',
  },
  blue: {
    iconWrap: 'bg-blue-50 text-blue-600 ring-blue-200/70 group-hover:bg-blue-600 group-hover:text-white',
    topBar: 'from-blue-500 to-sky-500',
    hoverBorder: 'hover:border-blue-200 hover:shadow-blue-500/10',
  },
  yellow: {
    iconWrap: 'bg-amber-50 text-amber-600 ring-amber-200/70 group-hover:bg-amber-500 group-hover:text-white',
    topBar: 'from-amber-400 to-yellow-500',
    hoverBorder: 'hover:border-amber-200 hover:shadow-amber-500/10',
  },
  pink: {
    iconWrap: 'bg-pink-50 text-pink-600 ring-pink-200/70 group-hover:bg-pink-600 group-hover:text-white',
    topBar: 'from-pink-500 to-rose-500',
    hoverBorder: 'hover:border-pink-200 hover:shadow-pink-500/10',
  },
  purple: {
    iconWrap: 'bg-purple-50 text-purple-600 ring-purple-200/70 group-hover:bg-purple-600 group-hover:text-white',
    topBar: 'from-purple-500 to-fuchsia-500',
    hoverBorder: 'hover:border-purple-200 hover:shadow-purple-500/10',
  },
  indigo: {
    iconWrap: 'bg-indigo-50 text-indigo-600 ring-indigo-200/70 group-hover:bg-indigo-600 group-hover:text-white',
    topBar: 'from-indigo-500 to-violet-600',
    hoverBorder: 'hover:border-indigo-200 hover:shadow-indigo-500/10',
  },
  teal: {
    iconWrap: 'bg-teal-50 text-teal-600 ring-teal-200/70 group-hover:bg-teal-600 group-hover:text-white',
    topBar: 'from-teal-400 to-cyan-500',
    hoverBorder: 'hover:border-teal-200 hover:shadow-teal-500/10',
  },
  slate: {
    iconWrap: 'bg-slate-100 text-slate-700 ring-slate-200/80 group-hover:bg-slate-800 group-hover:text-white',
    topBar: 'from-slate-600 to-slate-800',
    hoverBorder: 'hover:border-slate-300 hover:shadow-slate-500/10',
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
    theme: 'slate',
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
    iconWrap: 'bg-indigo-500/20 text-indigo-300 ring-indigo-400/30',
    glow: 'hover:border-indigo-400/50 hover:shadow-indigo-500/20',
    icon: Sparkles,
  },
  {
    title: 'Browser AI Background Remover',
    href: '/background-remover',
    desc: 'Run AI background removal locally via WebAssembly inside your browser—your photos never leave your device.',
    cta: 'Remove Background',
    iconWrap: 'bg-pink-500/20 text-pink-300 ring-pink-400/30',
    glow: 'hover:border-pink-400/50 hover:shadow-pink-500/20',
    icon: Eraser,
  },
  {
    title: 'PDF to Markdown for Notes & LLMs',
    href: '/pdf-to-markdown',
    desc: 'Extract clean Markdown formatting from PDFs so content pastes smoothly into Notion, Obsidian, GitHub, or AI prompts.',
    cta: 'Convert to Markdown',
    iconWrap: 'bg-emerald-500/20 text-emerald-300 ring-emerald-400/30',
    glow: 'hover:border-emerald-400/50 hover:shadow-emerald-500/20',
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

export default function Home() {
  const [activeTab, setActiveTab] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [openFaq, setOpenFaq] = useState(0);
  const searchInputRef = useRef(null);

  // Press "/" anywhere to jump straight into tool search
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
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans flex flex-col relative overflow-x-clip selection:bg-rose-500 selection:text-white">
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

      {/* Subtle Animated Background Mesh & Grid */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.4]"
          style={{
            backgroundImage:
              'radial-gradient(#cbd5e1 1px, transparent 1px)',
            backgroundSize: '26px 26px',
          }}
        />
        <div className="animate-blob-slow absolute -top-28 -left-24 w-[420px] h-[420px] rounded-full bg-rose-300/35 blur-[110px]" />
        <div className="animate-blob-reverse absolute top-16 -right-24 w-[420px] h-[420px] rounded-full bg-indigo-300/30 blur-[110px]" />
        <div className="animate-blob-slow absolute top-[460px] left-1/3 w-[360px] h-[360px] rounded-full bg-amber-200/30 blur-[120px]" />
      </div>

      <Navbar />

      <main className="flex-grow max-w-[1400px] w-full mx-auto px-4 sm:px-6 pt-28 pb-20">
        {/* Hero Section */}
        <header className="text-center mb-10 animate-fade-up">
          <div className="inline-flex items-center gap-2 bg-white/85 backdrop-blur-md border border-rose-200/80 px-4 py-1.5 rounded-full text-xs font-bold text-slate-800 shadow-sm mb-5">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-500 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#E5322D]" />
            </span>
            <Sparkles size={14} className="text-[#E5322D]" />
            <span>{ALL_TOOLS.length} Free PDF, OCR & AI Tools — No Sign-Up Required</span>
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-[56px] font-extrabold text-slate-900 mb-5 tracking-tight leading-[1.12] max-w-4xl mx-auto">
            Every PDF Tool You Need,{' '}
            <span className="bg-gradient-to-r from-[#E5322D] via-orange-500 to-indigo-600 bg-clip-text text-transparent animate-gradient-x">
              in One Fast Web App
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed mb-7">
            Merge, split, compress, convert Office files, sign documents, extract text with OCR,
            and summarize long PDFs with AI—free and directly inside your browser.
          </p>

          {/* Quick Trust Highlights */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 text-xs sm:text-sm font-medium text-slate-600">
            <span className="inline-flex items-center gap-1.5 bg-white/80 backdrop-blur-sm border border-slate-200/80 px-3.5 py-1.5 rounded-full shadow-xs">
              <CheckCircle2 size={15} className="text-emerald-500" /> 100% Free Forever
            </span>
            <span className="inline-flex items-center gap-1.5 bg-white/80 backdrop-blur-sm border border-slate-200/80 px-3.5 py-1.5 rounded-full shadow-xs">
              <Cpu size={15} className="text-indigo-500" /> Local Browser Privacy
            </span>
            <span className="inline-flex items-center gap-1.5 bg-white/80 backdrop-blur-sm border border-slate-200/80 px-3.5 py-1.5 rounded-full shadow-xs">
              <Cloud size={15} className="text-blue-500" /> Up to 100 MB Uploads
            </span>
          </div>
        </header>

        {/* Glassmorphic Quick Search Bar */}
        <div className="max-w-xl mx-auto mb-7 relative group animate-fade-up" style={{ animationDelay: '80ms' }}>
          <div className="absolute -inset-0.5 rounded-2xl bg-gradient-to-r from-rose-500/30 via-orange-400/30 to-indigo-500/30 blur opacity-0 group-focus-within:opacity-100 transition duration-300 pointer-events-none" />
          <div className="relative flex items-center bg-white/95 backdrop-blur-xl border border-slate-200/90 group-focus-within:border-rose-400 rounded-2xl shadow-md shadow-slate-900/5 transition-all">
            <Search
              size={19}
              className="text-slate-400 group-focus-within:text-[#E5322D] ml-4 transition-colors shrink-0"
            />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tools (e.g., merge, excel, exam kit, summary, ocr)..."
              aria-label="Search PDF tools"
              className="w-full bg-transparent py-3.5 px-3.5 text-sm sm:text-[15px] text-slate-900 placeholder:text-slate-400 outline-none"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="mr-3 p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer"
              >
                <X size={16} />
              </button>
            ) : (
              <kbd className="hidden sm:inline-flex items-center mr-3.5 px-2 py-0.5 text-[11px] font-semibold text-slate-400 bg-slate-100 border border-slate-200 rounded-md">
                /
              </kbd>
            )}
          </div>
        </div>

        {/* Category Filter Tabs */}
        <nav
          aria-label="Tool categories"
          className="flex flex-wrap justify-center gap-2 mb-10 animate-fade-up"
          style={{ animationDelay: '140ms' }}
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-slate-900 to-slate-800 text-white shadow-md shadow-slate-900/20 scale-[1.03]'
                    : 'bg-white/85 backdrop-blur-sm text-slate-700 hover:text-slate-900 hover:bg-white border border-slate-200/90 hover:border-slate-300 shadow-xs hover:-translate-y-0.5'
                }`}
              >
                <span>{tab}</span>
                <span
                  className={`text-[11px] px-1.5 py-0.5 rounded-full font-bold ${
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {tabCounts[tab] || 0}
                </span>
              </button>
            );
          })}
        </nav>

        {/* All Tools Grid */}
        <section aria-labelledby="tools-heading" className="mb-24">
          <h2 id="tools-heading" className="sr-only">
            All PDF and AI Tools
          </h2>

          {filteredTools.length === 0 ? (
            <div className="bg-white/90 backdrop-blur-md border border-slate-200 rounded-3xl p-12 text-center shadow-sm max-w-lg mx-auto animate-fade-up">
              <div className="w-14 h-14 rounded-2xl bg-rose-50 text-[#E5322D] flex items-center justify-center mx-auto mb-4">
                <Search size={26} />
              </div>
              <p className="text-slate-800 font-bold text-base mb-1">
                No tools matched “{searchQuery}”
              </p>
              <p className="text-slate-500 text-sm mb-5">
                Try searching by file format like Word, JPG, Excel, or OCR.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveTab('All');
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-sm font-bold bg-[#E5322D] text-white hover:bg-rose-700 shadow-md shadow-rose-500/25 transition cursor-pointer"
              >
                Show all {ALL_TOOLS.length} tools
              </button>
            </div>
          ) : (
            <div
              key={`${activeTab}-${searchQuery}`}
              className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 xl:gap-5"
            >
              {filteredTools.map((tool, index) => {
                const ToolIcon = tool.icon;
                const style = THEME_STYLES[tool.theme] || THEME_STYLES.slate;
                return (
                  <Link
                    href={tool.href}
                    key={tool.href}
                    style={{ animationDelay: `${Math.min(index * 25, 350)}ms` }}
                    className={`tool-card animate-card-in group relative bg-white/95 backdrop-blur-sm p-6 rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-xl ${style.hoverBorder} h-full flex flex-col justify-between overflow-hidden transition-all duration-300 hover:-translate-y-1.5`}
                  >
                    {/* Top Gradient Accent Bar */}
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${style.topBar} scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300`}
                    />

                    <div>
                      <div className="flex items-start justify-between gap-2 mb-4">
                        <div
                          className={`w-12 h-12 rounded-xl ring-1 flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:-rotate-3 ${style.iconWrap}`}
                        >
                          <ToolIcon size={24} strokeWidth={1.8} />
                        </div>

                        {tool.badge && (
                          <span className="inline-flex items-center gap-1 bg-gradient-to-r from-rose-500 to-orange-500 text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-sm">
                            <Sparkles size={11} />
                            {tool.badge}
                          </span>
                        )}
                      </div>

                      <h3 className="text-[17px] font-bold text-slate-900 mb-2 group-hover:text-[#E5322D] transition-colors flex items-center justify-between gap-2">
                        <span>{tool.title}</span>
                        <ArrowRight
                          size={16}
                          className="text-[#E5322D] opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300 shrink-0"
                        />
                      </h3>

                      <p className="text-[13px] text-slate-500 group-hover:text-slate-600 leading-relaxed transition-colors">
                        {tool.desc}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        {tool.category}
                      </span>
                      <span className="text-xs font-semibold text-slate-400 group-hover:text-[#E5322D] transition-colors">
                        Open tool
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* How MasterPdf Processes Files */}
        <section className="mb-20">
          <div className="text-center mb-10">
            <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#E5322D] bg-rose-50 border border-rose-200/70 px-3 py-1 rounded-full mb-3">
              Smart Hybrid Engine
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 mb-3 tracking-tight">
              How MasterPdf Keeps Workflows Fast & Practical
            </h2>
            <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto">
              Instead of routing every task through heavy servers, MasterPdf combines browser-side
              processing with targeted cloud APIs where accuracy matters.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="group bg-white/95 backdrop-blur-sm p-7 rounded-3xl shadow-sm hover:shadow-xl hover:shadow-emerald-500/10 border border-slate-200/80 hover:border-emerald-200 transition-all duration-300 hover:-translate-y-1">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400 to-green-600 text-white flex items-center justify-center mb-5 shadow-lg shadow-emerald-500/25 group-hover:scale-110 transition-transform duration-300">
                <Cpu size={24} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Local Browser Processing</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Everyday tools like Split, Rotate, Organize, Crop, Edit, Sign, Watermark, Page
                Numbers, PDF Forms, Scan to PDF (Tesseract.js), and Background Remover run directly
                on your device.
              </p>
            </div>

            <div className="group bg-white/95 backdrop-blur-sm p-7 rounded-3xl shadow-sm hover:shadow-xl hover:shadow-blue-500/10 border border-slate-200/80 hover:border-blue-200 transition-all duration-300 hover:-translate-y-1">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center mb-5 shadow-lg shadow-blue-500/25 group-hover:scale-110 transition-transform duration-300">
                <Cloud size={24} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">High-Fidelity Conversions</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Complex Office conversions (Word, Excel, PowerPoint, PDF/A), PDF compression, OCR
                extraction, and encryption use serverless APIs with temporary cloud transfers up to
                100 MB.
              </p>
            </div>

            <div className="group bg-white/95 backdrop-blur-sm p-7 rounded-3xl shadow-sm hover:shadow-xl hover:shadow-purple-500/10 border border-slate-200/80 hover:border-purple-200 transition-all duration-300 hover:-translate-y-1">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-500 to-orange-500 text-white flex items-center justify-center mb-5 shadow-lg shadow-rose-500/25 group-hover:scale-110 transition-transform duration-300">
                <ShieldCheck size={24} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Clean, No-Paywall Access</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Open any utility directly in your browser without forced desktop installs, popup
                clutter, or locked daily conversion counters.
              </p>
            </div>
          </div>
        </section>

        {/* Featured AI & Productivity Tools (Premium Dark Banner) */}
        <section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white rounded-3xl p-7 sm:p-11 shadow-2xl shadow-slate-900/20 mb-20">
          {/* Decorative Glows */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-rose-500/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-indigo-500/25 blur-3xl"
          />

          <div className="relative flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-9">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-300 bg-rose-500/15 border border-rose-400/25 px-3 py-1 rounded-full mb-3">
                <Sparkles size={13} /> Powered by AI & WebAssembly
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-2">
                Standout AI & Document Workflows
              </h2>
              <p className="text-sm sm:text-base text-slate-300 max-w-xl">
                Built for students, developers, and teams who work with PDFs every day.
              </p>
            </div>
            <Link
              href="/services"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold bg-white text-slate-900 hover:bg-rose-500 hover:text-white transition-all duration-200 shrink-0 shadow-lg"
            >
              Explore all services <ArrowRight size={16} />
            </Link>
          </div>

          <div className="relative grid grid-cols-1 md:grid-cols-3 gap-6">
            {FEATURED_WORKFLOWS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  href={item.href}
                  key={item.href}
                  className={`group bg-white/[0.06] backdrop-blur-md border border-white/10 rounded-2xl p-6 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1.5 hover:bg-white/[0.1] hover:shadow-xl ${item.glow}`}
                >
                  <div>
                    <div
                      className={`w-11 h-11 rounded-xl ring-1 flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110 ${item.iconWrap}`}
                    >
                      <Icon size={22} />
                    </div>
                    <h3 className="font-bold text-white text-lg mb-2">{item.title}</h3>
                    <p className="text-sm text-slate-300 leading-relaxed mb-5">{item.desc}</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-rose-400 group-hover:text-rose-300">
                    {item.cta}
                    <ArrowRight
                      size={15}
                      className="transition-transform duration-200 group-hover:translate-x-1"
                    />
                  </span>
                </Link>
              );
            })}
          </div>

          <div className="relative mt-9 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-xs sm:text-sm text-slate-300">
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
              className="text-sm font-semibold text-white/80 hover:text-white transition inline-flex items-center gap-1"
            >
              About MasterPdf <ArrowRight size={14} />
            </Link>
          </div>
        </section>

        {/* Frequently Asked Questions (Smooth Accordion) */}
        <section className="max-w-3xl mx-auto">
          <div className="text-center mb-8">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2 tracking-tight">
              Frequently Asked Questions
            </h2>
            <p className="text-sm text-slate-500">
              Quick answers about privacy, file limits, and browser processing.
            </p>
          </div>

          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  className={`bg-white/95 backdrop-blur-sm border rounded-2xl transition-all duration-200 ${
                    isOpen
                      ? 'border-rose-200 shadow-md shadow-rose-500/5'
                      : 'border-slate-200/90 shadow-xs hover:border-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                    className="w-full p-5 text-left font-bold text-slate-900 cursor-pointer flex items-center justify-between gap-4"
                  >
                    <span className={isOpen ? 'text-[#E5322D] transition-colors' : ''}>
                      {item.q}
                    </span>
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all duration-300 ${
                        isOpen
                          ? 'bg-rose-50 text-[#E5322D] rotate-180'
                          : 'bg-slate-100 text-slate-500'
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
                      <p className="px-5 pb-5 text-sm text-slate-600 leading-relaxed">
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
        @keyframes fadeUp {
          from {
            opacity: 0;
            transform: translateY(16px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes blobFloat {
          0%, 100% {
            transform: translate(0px, 0px) scale(1);
          }
          33% {
            transform: translate(28px, -22px) scale(1.06);
          }
          66% {
            transform: translate(-18px, 24px) scale(0.95);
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

        .animate-fade-up {
          animation: fadeUp 0.55s cubic-bezier(0.16, 1, 0.3, 1) both;
        }

        .animate-card-in {
          animation: fadeUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) both;
        }

        .animate-blob-slow {
          animation: blobFloat 18s ease-in-out infinite;
        }

        .animate-blob-reverse {
          animation: blobFloat 22s ease-in-out infinite reverse;
        }

        .animate-gradient-x {
          background-size: 200% 200%;
          animation: gradientShift 6s ease infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .animate-fade-up,
          .animate-card-in,
          .animate-blob-slow,
          .animate-blob-reverse,
          .animate-gradient-x {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}

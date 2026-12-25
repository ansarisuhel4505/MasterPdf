import React, { useState, useMemo } from 'react';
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

const ALL_TOOLS = [
  {
    title: 'Merge PDF',
    href: '/merge-pdf',
    desc: 'Combine multiple PDFs, reorder pages with drag and drop, and insert images or blank pages.',
    color: 'text-red-500',
    icon: Merge,
    category: 'Organize PDF',
  },
  {
    title: 'Split PDF',
    href: '/split-pdf',
    desc: 'Separate one page or extract a custom page range into independent PDF files.',
    color: 'text-orange-500',
    icon: Scissors,
    category: 'Organize PDF',
  },
  {
    title: 'Compress PDF',
    href: '/compress-pdf',
    desc: 'Reduce PDF file size for faster email attachments and portal uploads.',
    color: 'text-green-600',
    icon: Minimize2,
    category: 'Optimize PDF',
  },
  {
    title: 'PDF to Word',
    href: '/pdf-to-word',
    desc: 'Convert PDF documents into editable DOC and DOCX Word files.',
    color: 'text-blue-600',
    icon: FileText,
    category: 'Convert PDF',
  },
  {
    title: 'PDF to PowerPoint',
    href: '/pdf-to-powerpoint',
    desc: 'Turn PDF pages into editable PPT and PPTX presentation slides.',
    color: 'text-orange-600',
    icon: Presentation,
    category: 'Convert PDF',
  },
  {
    title: 'PDF to Excel',
    href: '/pdf-to-excel',
    desc: 'Extract tables and structured data from PDFs into Excel spreadsheets.',
    color: 'text-green-500',
    icon: FileSpreadsheet,
    category: 'Convert PDF',
  },
  {
    title: 'Word to PDF',
    href: '/word-to-pdf',
    desc: 'Convert DOC and DOCX files into clean, shareable PDF documents.',
    color: 'text-blue-500',
    icon: FileText,
    category: 'Convert PDF',
  },
  {
    title: 'PowerPoint to PDF',
    href: '/powerpoint-to-pdf',
    desc: 'Save PPT and PPTX slide decks as easy-to-view PDF files.',
    color: 'text-orange-400',
    icon: Presentation,
    category: 'Convert PDF',
  },
  {
    title: 'Exam & Form Kit',
    href: '/exam-form-kit',
    desc: 'UPSC, SSC, GATE, Passport & PAN photo/sign resizer, self-attested stamp & target-KB PDF.',
    color: 'text-red-600',
    badge: 'New!',
    icon: FileDigit,
    category: 'Workflows',
  },
  {
    title: 'Excel to PDF',
    href: '/excel-to-pdf',
    desc: 'Convert XLS and XLSX spreadsheets into print-ready PDF documents.',
    color: 'text-green-400',
    icon: FileSpreadsheet,
    category: 'Convert PDF',
  },
  {
    title: 'Edit PDF',
    href: '/edit-pdf',
    desc: 'Add text, images, shapes, or freehand annotations right inside your browser.',
    color: 'text-red-400',
    icon: PenTool,
    category: 'Edit PDF',
  },
  {
    title: 'PDF to JPG',
    href: '/pdf-to-jpg',
    desc: 'Export PDF pages into JPG/PNG images quickly for sharing or slides.',
    color: 'text-yellow-500',
    icon: ImageIcon,
    category: 'Convert PDF',
  },
  {
    title: 'JPG to PDF',
    href: '/jpg-to-pdf',
    desc: 'Convert JPG and PNG images to PDF with custom orientation and margins.',
    color: 'text-yellow-600',
    icon: ImageIcon,
    category: 'Convert PDF',
  },
  {
    title: 'Sign PDF',
    href: '/sign-pdf',
    desc: 'Draw, type, or upload your signature and place it anywhere on a PDF page.',
    color: 'text-blue-700',
    icon: FileSignature,
    category: 'PDF Security',
  },
  {
    title: 'Watermark',
    href: '/watermark',
    desc: 'Stamp custom text or image watermarks with adjustable opacity and position.',
    color: 'text-pink-600',
    icon: Type,
    category: 'Edit PDF',
  },
  {
    title: 'Rotate PDF',
    href: '/rotate-pdf',
    desc: 'Rotate individual or multiple PDF pages to the correct orientation.',
    color: 'text-purple-600',
    icon: RotateCw,
    category: 'Organize PDF',
  },
  {
    title: 'HTML to PDF',
    href: '/html-to-pdf',
    desc: 'Convert web page URLs or raw HTML code directly into PDF documents.',
    color: 'text-blue-400',
    icon: Globe,
    category: 'Convert PDF',
  },
  {
    title: 'Unlock PDF',
    href: '/unlock-pdf',
    desc: 'Remove known password protection from your encrypted PDF files.',
    color: 'text-gray-500',
    icon: Unlock,
    category: 'PDF Security',
  },
  {
    title: 'Protect PDF',
    href: '/protect-pdf',
    desc: 'Encrypt PDF files with a password to prevent unauthorized viewing.',
    color: 'text-blue-800',
    icon: Lock,
    category: 'PDF Security',
  },
  {
    title: 'Organize PDF',
    href: '/organize-pdf',
    desc: 'Reorder, delete, or arrange pages inside your PDF document visually.',
    color: 'text-orange-700',
    icon: Layers,
    category: 'Organize PDF',
  },
  {
    title: 'PDF to PDF/A',
    href: '/pdf-to-pdfa',
    desc: 'Transform standard PDFs into ISO-compliant PDF/A files for long-term archiving.',
    color: 'text-teal-600',
    icon: FileDigit,
    category: 'Convert PDF',
  },
  {
    title: 'Repair PDF',
    href: '/repair-pdf',
    desc: 'Attempt to recover data and fix structure errors in damaged PDF files.',
    color: 'text-green-700',
    icon: Wrench,
    category: 'Optimize PDF',
  },
  {
    title: 'Page numbers',
    href: '/page-numbers',
    desc: 'Add page numbers to PDFs with custom position, format, and font styling.',
    color: 'text-red-600',
    icon: ListOrdered,
    category: 'Edit PDF',
  },
  {
    title: 'Scan to PDF',
    href: '/scan-to-pdf',
    desc: 'Turn scanned document photos into PDFs with browser-based Tesseract OCR.',
    color: 'text-orange-500',
    icon: Scan,
    category: 'Workflows',
  },
  {
    title: 'OCR PDF',
    href: '/ocr-pdf',
    desc: 'Extract selectable text from scanned PDF documents into TXT or other formats.',
    color: 'text-blue-600',
    icon: ScanText,
    category: 'Optimize PDF',
  },
  {
    title: 'Compare PDF',
    href: '/compare-pdf',
    desc: 'Compare two PDF versions to spot edits, additions, and content changes.',
    color: 'text-indigo-500',
    icon: SplitSquareHorizontal,
    category: 'Workflows',
  },
  {
    title: 'Redact PDF',
    href: '/redact-pdf',
    desc: 'Remove sensitive personal details and private sections before sharing PDFs.',
    color: 'text-gray-800',
    icon: Shield,
    category: 'PDF Security',
  },
  {
    title: 'Crop PDF',
    href: '/crop-pdf',
    desc: 'Trim unwanted margins or focus on specific areas of your PDF pages.',
    color: 'text-pink-500',
    icon: Crop,
    category: 'Edit PDF',
  },
  {
    title: 'PDF Forms',
    href: '/pdf-forms',
    desc: 'Fill out PDF forms and add text fields or annotations inside your browser.',
    color: 'text-purple-500',
    icon: FormInput,
    category: 'Workflows',
  },
  {
    title: 'AI Summarizer',
    href: '/ai-summarizer',
    desc: 'Generate concise bullet or paragraph summaries from long PDF documents.',
    color: 'text-indigo-600',
    badge: 'New!',
    icon: MessageSquare,
    category: 'PDF Intelligence',
  },
  {
    title: 'Translate PDF',
    href: '/translate-pdf',
    desc: 'Translate PDF content across multiple languages using AI processing.',
    color: 'text-blue-500',
    badge: 'New!',
    icon: Languages,
    category: 'PDF Intelligence',
  },
  {
    title: 'PDF to Markdown',
    href: '/pdf-to-markdown',
    desc: 'Convert PDFs into clean Markdown text ready for notes, docs, and LLMs.',
    color: 'text-gray-700',
    badge: 'New!',
    icon: FileCode2,
    category: 'Convert PDF',
  },
  {
    title: 'Background Remover',
    href: '/background-remover',
    desc: 'Remove image backgrounds locally via AI WebAssembly with custom colors.',
    color: 'text-pink-600',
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
    accent: 'text-indigo-600',
    icon: Sparkles,
  },
  {
    title: 'Browser AI Background Remover',
    href: '/background-remover',
    desc: 'Run AI background removal locally via WebAssembly inside your browser—your photos never leave your device.',
    cta: 'Remove Background',
    accent: 'text-pink-600',
    icon: Eraser,
  },
  {
    title: 'PDF to Markdown for Notes & LLMs',
    href: '/pdf-to-markdown',
    desc: 'Extract clean Markdown formatting from PDFs so content pastes smoothly into Notion, Obsidian, GitHub, or AI prompts.',
    cta: 'Convert to Markdown',
    accent: 'text-gray-800',
    icon: FileCode2,
  },
];

const FAQS = [
  {
    q: 'Are MasterPdf tools free to use?',
    a: 'Yes. All 32 PDF, image, OCR, and AI utilities on MasterPdf are free to use directly from your web browser without subscription paywalls.',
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
    <div className="min-h-screen bg-[#F5F5F7] text-gray-900 font-sans flex flex-col">
      <Head>
        <title>MasterPdf — Free Online PDF Tools, AI Summarizer & OCR</title>
        <meta
          name="description"
          content="Merge, split, compress, convert, edit, sign, OCR, and summarize PDFs online for free with MasterPdf. Fast browser-side and cloud PDF tools in one place."
        />
        <meta name="robots" content="index, follow" />
        <meta
          property="og:title"
          content="MasterPdf — Free Online PDF Tools, AI Summarizer & OCR"
        />
        <meta
          property="og:description"
          content="32 free PDF, Office conversion, OCR, background removal, and AI document tools in one fast web platform."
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

      <Navbar />

      <main className="flex-grow max-w-[1400px] w-full mx-auto px-4 pt-28 pb-16">
        {/* Hero Section */}
        <header className="text-center mb-8">
          <div className="inline-flex items-center gap-2 bg-white border border-gray-200 px-3.5 py-1 rounded-full text-xs font-semibold text-gray-700 shadow-sm mb-4">
            <Sparkles size={14} className="text-[#E5322D]" /> 32 Free PDF, OCR & AI Tools
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-[42px] font-bold text-gray-900 mb-4 tracking-tight leading-tight">
            Every PDF Tool You Need, in One Fast Web App
          </h1>
          <p className="text-base sm:text-lg text-gray-600 max-w-3xl mx-auto leading-relaxed">
            Merge, split, compress, convert Office files, sign documents, extract text with OCR,
            and summarize long PDFs with AI—free and directly inside your browser.
          </p>
        </header>

        {/* Quick Search Bar */}
        <div className="max-w-lg mx-auto mb-6 relative">
          <Search
            size={18}
            className="text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tools (e.g., merge, excel, summary, ocr)..."
            aria-label="Search PDF tools"
            className="w-full bg-white border border-gray-200 rounded-full py-2.5 pl-10 pr-10 text-sm text-gray-900 shadow-sm outline-none focus:border-[#E5322D]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Category Filter Tabs */}
        <nav aria-label="Tool categories" className="flex flex-wrap justify-center gap-2 mb-10">
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition cursor-pointer ${
                activeTab === tab
                  ? 'bg-gray-900 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200 shadow-sm'
              }`}
            >
              {tab}
            </button>
          ))}
        </nav>

        {/* All Tools Grid */}
        <section aria-labelledby="tools-heading" className="mb-20">
          <h2 id="tools-heading" className="sr-only">
            All PDF and AI Tools
          </h2>

          {filteredTools.length === 0 ? (
            <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center shadow-sm">
              <p className="text-gray-600 text-sm mb-3">
                No tools matched “{searchQuery}”.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveTab('All');
                }}
                className="text-sm font-bold text-[#E5322D] hover:underline cursor-pointer"
              >
                Show all 32 tools
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 xl:gap-5">
              {filteredTools.map((tool) => {
                const ToolIcon = tool.icon;
                return (
                  <Link
                    href={tool.href}
                    key={tool.href}
                    className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md border border-gray-100 h-full block relative group transition-all duration-200"
                  >
                    {tool.badge && (
                      <span className="absolute top-4 right-4 bg-teal-100 text-teal-700 text-xs font-bold px-2 py-1 rounded-md">
                        {tool.badge}
                      </span>
                    )}
                    <div className={`w-10 h-10 mb-4 flex items-center justify-center ${tool.color}`}>
                      <ToolIcon size={36} strokeWidth={1.5} />
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 mb-2 group-hover:text-[#E5322D] transition-colors">
                      {tool.title}
                    </h3>
                    <p className="text-[13px] text-gray-500 leading-relaxed">{tool.desc}</p>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* How MasterPdf Processes Files (Original Hybrid Section) */}
        <section className="mb-16">
          <div className="text-center mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">
              How MasterPdf Keeps Workflows Fast & Practical
            </h2>
            <p className="text-sm sm:text-base text-gray-600 max-w-2xl mx-auto">
              Instead of routing every task through heavy servers, MasterPdf combines browser-side
              processing with targeted cloud APIs where accuracy matters.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-7 rounded-2xl shadow-sm border border-gray-200">
              <div className="w-11 h-11 rounded-xl bg-green-100 text-green-700 flex items-center justify-center mb-4">
                <Cpu size={22} />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Local Browser Processing</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Everyday tools like Split, Rotate, Organize, Crop, Edit, Sign, Watermark, Page
                Numbers, PDF Forms, Scan to PDF (Tesseract.js), and Background Remover run directly
                on your device.
              </p>
            </div>

            <div className="bg-white p-7 rounded-2xl shadow-sm border border-gray-200">
              <div className="w-11 h-11 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center mb-4">
                <Cloud size={22} />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">High-Fidelity Conversions</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Complex Office conversions (Word, Excel, PowerPoint, PDF/A), PDF compression, OCR
                extraction, and encryption use serverless APIs with temporary cloud transfers up to
                100 MB.
              </p>
            </div>

            <div className="bg-white p-7 rounded-2xl shadow-sm border border-gray-200">
              <div className="w-11 h-11 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center mb-4">
                <ShieldCheck size={22} />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Clean, No-Paywall Access</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Open any utility directly in your browser without forced desktop installs, popup
                clutter, or locked daily conversion counters.
              </p>
            </div>
          </div>
        </section>

        {/* Featured AI & Productivity Tools */}
        <section className="bg-white border border-gray-200 rounded-2xl p-7 sm:p-10 shadow-sm mb-16">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">
                Standout AI & Document Workflows
              </h2>
              <p className="text-sm text-gray-600">
                Built for students, developers, and teams who work with PDFs every day.
              </p>
            </div>
            <Link
              href="/services"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#E5322D] hover:underline shrink-0"
            >
              Explore all services <ArrowRight size={16} />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {FEATURED_WORKFLOWS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.href}
                  className="bg-gray-50 border border-gray-200 rounded-xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <Icon size={24} className={`${item.accent} mb-3`} />
                    <h3 className="font-bold text-gray-900 text-base mb-2">{item.title}</h3>
                    <p className="text-sm text-gray-600 leading-relaxed mb-4">{item.desc}</p>
                  </div>
                  <Link
                    href={item.href}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-[#E5322D] hover:underline"
                  >
                    {item.cta} <ArrowRight size={15} />
                  </Link>
                </div>
              );
            })}
          </div>

          <div className="mt-8 pt-6 border-t border-gray-200 flex flex-wrap items-center justify-between gap-4">
            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-xs sm:text-sm text-gray-700">
              <li className="flex items-center gap-1.5">
                <CheckCircle2 size={16} className="text-green-600 shrink-0" />
                32 Integrated Utilities
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 size={16} className="text-green-600 shrink-0" />
                Works on Desktop & Mobile Browsers
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 size={16} className="text-green-600 shrink-0" />
                Up to 100 MB Cloud Uploads
              </li>
            </ul>
            <Link
              href="/about"
              className="text-sm font-semibold text-gray-800 hover:text-[#E5322D] transition"
            >
              About MasterPdf →
            </Link>
          </div>
        </section>

        {/* Frequently Asked Questions */}
        <section className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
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
      </main>

      <Footer />
    </div>
  );
}

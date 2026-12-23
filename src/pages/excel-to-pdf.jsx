import React, { useState, useEffect, useRef } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { upload } from '@vercel/blob/client';
import JSZip from 'jszip';
import {
  UploadCloud,
  FileSpreadsheet,
  X,
  ArrowRight,
  Settings,
  Download,
  CheckCircle2,
  Trash2,
  Plus,
  ChevronDown,
  ChevronUp,
  History,
  Lock,
  Layers,
  ShieldCheck,
  Loader2,
  AlertTriangle,
  Globe,
  RefreshCw,
  FileText,
  Copy,
  Check,
  Minimize2,
} from 'lucide-react';

const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB (matches /api/upload limit)
const PAGE_URL = 'https://pdftools.suhelansari.tech/excel-to-pdf';
const STORAGE_KEY = 'masterpdf_excel_to_pdf_history';

const translations = {
  en: {
    title: 'Convert Excel to PDF',
    subtitle:
      'Turn .xlsx and .xls spreadsheets into clean, print-ready PDF files in seconds. Customize page size, orientation, watermarks, or merge multiple workbooks.',
    selectFiles: 'Select Excel files',
    dropHint: 'or drag and drop .xlsx / .xls files here (up to 100 MB each)',
    addMore: 'Add more files',
    clearAll: 'Clear all',
    options: 'Conversion Options',
    pageSize: 'Page Size',
    defaultSize: 'Default (from sheet)',
    orientation: 'Orientation',
    defaultOrientation: 'Default',
    portrait: 'Portrait',
    landscape: 'Landscape',
    mergeLabel: 'Merge all Excel files into one PDF',
    compressLabel: 'Compress output PDF',
    advanced: 'Security & Watermark',
    passwordLabel: 'Password Protect PDF (optional)',
    passwordPlaceholder: 'Enter password (min 4 chars)',
    confirmPasswordLabel: 'Confirm Password',
    confirmPasswordPlaceholder: 'Re-enter password',
    watermarkLabel: 'Watermark Text (optional)',
    watermarkPlaceholder: 'e.g., CONFIDENTIAL',
    watermarkPosition: 'Watermark Position',
    watermarkColor: 'Color',
    watermarkSize: 'Font Size',
    watermarkOpacity: 'Opacity (%)',
    multiFileNote:
      'Password, watermark, and compression apply to single-file output or when "Merge all Excel files into one PDF" is enabled.',
    convertBtn: 'Convert to PDF',
    uploading: 'Uploading',
    converting: 'Converting spreadsheets to PDF...',
    successTitle: 'Your Excel file(s) are ready!',
    downloadPdf: 'Download PDF',
    downloadAllZip: 'Download All as ZIP',
    copyLink: 'Copy Share Link',
    copied: 'Link Copied',
    convertAnother: 'Convert More Files',
    history: 'Recent Conversions',
    clearHistory: 'Clear',
  },
  hi: {
    title: 'Excel को PDF में बदलें',
    subtitle:
      'अपनी .xlsx और .xls स्प्रेडशीट को कुछ सेकंड में साफ, प्रिंट-रेडी PDF में बदलें। पेज साइज़, ओरिएंटेशन, वॉटरमार्क सेट करें या कई फ़ाइलों को एक PDF में मर्ज करें।',
    selectFiles: 'Excel फ़ाइलें चुनें',
    dropHint: 'या .xlsx / .xls फ़ाइलें यहाँ ड्रैग और ड्रॉप करें (अधिकतम 100 MB)',
    addMore: 'और फ़ाइलें जोड़ें',
    clearAll: 'सभी हटाएं',
    options: 'कन्वर्शन विकल्प',
    pageSize: 'पेज साइज़',
    defaultSize: 'डिफ़ॉल्ट (शीट के अनुसार)',
    orientation: 'ओरिएंटेशन',
    defaultOrientation: 'डिफ़ॉल्ट',
    portrait: 'पोर्ट्रेट (खड़ा)',
    landscape: 'लैंडस्केप (आड़ा)',
    mergeLabel: 'सभी Excel फ़ाइलों को एक PDF में मर्ज करें',
    compressLabel: 'आउटपुट PDF को कंप्रेस करें',
    advanced: 'पासवर्ड और वॉटरमार्क',
    passwordLabel: 'PDF पासवर्ड सुरक्षा (वैकल्पिक)',
    passwordPlaceholder: 'पासवर्ड दर्ज करें (कम से कम 4 अक्षर)',
    confirmPasswordLabel: 'पासवर्ड की पुष्टि करें',
    confirmPasswordPlaceholder: 'पासवर्ड दोबारा दर्ज करें',
    watermarkLabel: 'वॉटरमार्क टेक्स्ट (वैकल्पिक)',
    watermarkPlaceholder: 'जैसे: CONFIDENTIAL',
    watermarkPosition: 'वॉटरमार्क स्थिति',
    watermarkColor: 'रंग',
    watermarkSize: 'फ़ॉन्ट साइज़',
    watermarkOpacity: 'अपारदर्शिता (%)',
    multiFileNote:
      'पासवर्ड, वॉटरमार्क और कम्प्रेशन एक फ़ाइल या "सभी Excel फ़ाइलों को एक PDF में मर्ज करें" विकल्प चालू होने पर ही लागू होते हैं।',
    convertBtn: 'PDF में बदलें',
    uploading: 'अपलोड हो रहा है',
    converting: 'स्प्रेडशीट PDF में बदली जा रही हैं...',
    successTitle: 'आपकी PDF फ़ाइलें तैयार हैं!',
    downloadPdf: 'PDF डाउनलोड करें',
    downloadAllZip: 'सभी को ZIP में डाउनलोड करें',
    copyLink: 'शेयर लिंक कॉपी करें',
    copied: 'लिंक कॉपी हुआ',
    convertAnother: 'और फ़ाइलें कन्वर्ट करें',
    history: 'हाल के कन्वर्शन',
    clearHistory: 'साफ़ करें',
  },
};

const FAQS = [
  {
    q: 'Which Excel file formats are supported?',
    a: 'You can upload both modern Excel workbooks (.xlsx) and legacy spreadsheets (.xls), up to 100 MB per file.',
  },
  {
    q: 'Can I convert multiple Excel spreadsheets into a single PDF?',
    a: 'Yes. Upload two or more Excel files and keep "Merge all Excel files into one PDF" checked to combine them in order into one PDF document, or uncheck it to download them separately or as a ZIP archive.',
  },
  {
    q: 'How do I prevent wide columns from getting cut off?',
    a: 'Switch Page Orientation to Landscape or pick a larger Page Size such as Legal or A3 before converting so wide spreadsheet tables fit comfortably across the page.',
  },
  {
    q: 'How are my Excel files processed?',
    a: 'Uploaded spreadsheets are transferred temporarily to cloud storage so the server-side conversion engine can render Excel formulas, formatting, and multi-sheet layouts accurately into PDF.',
  },
];

const RELATED_TOOLS = [
  { name: 'PDF to Excel', href: '/pdf-to-excel', desc: 'Extract tables back into editable XLSX.' },
  { name: 'Word to PDF', href: '/word-to-pdf', desc: 'Convert DOC and DOCX files cleanly.' },
  { name: 'PowerPoint to PDF', href: '/powerpoint-to-pdf', desc: 'Save PPTX slides as shareable PDFs.' },
  { name: 'Merge PDF', href: '/merge-pdf', desc: 'Combine multiple PDF documents in order.' },
  { name: 'Compress PDF', href: '/compress-pdf', desc: 'Shrink PDF size for email or uploads.' },
  { name: 'Protect PDF', href: '/protect-pdf', desc: 'Encrypt any PDF with a password.' },
];

const jsonLdSchema = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'SoftwareApplication',
      name: 'MasterPdf Excel to PDF Converter',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Any (Web Browser)',
      url: PAGE_URL,
      description:
        'Free online Excel to PDF converter supporting .xlsx and .xls workbooks with page size, orientation, merge, watermark, compression, and password options.',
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

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getBaseName(filename) {
  return filename.replace(/\.[^/.]+$/, '') || 'spreadsheet';
}

function isValidExcelFile(file) {
  const lower = file.name.toLowerCase();
  return lower.endsWith('.xlsx') || lower.endsWith('.xls');
}

export default function ExcelToPdf() {
  const fileInputRef = useRef(null);

  const [lang, setLang] = useState('en');
  const [files, setFiles] = useState([]);
  const [isDragging, setIsDragging] = useState(false);

  // Conversion options (matching /api/master-convert action: 'excel-to-pdf')
  const [pageSize, setPageSize] = useState('a4');
  const [orientation, setOrientation] = useState('portrait');
  const [mergeFiles, setMergeFiles] = useState(true);
  const [compressOutput, setCompressOutput] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [watermark, setWatermark] = useState('');
  const [watermarkPosition, setWatermarkPosition] = useState('diagonal');
  const [watermarkColor, setWatermarkColor] = useState('#444444');
  const [watermarkFontSize, setWatermarkFontSize] = useState(24);
  const [watermarkOpacity, setWatermarkOpacity] = useState(30);

  // Processing & result state
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [resultUrls, setResultUrls] = useState([]);
  const [isZipping, setIsZipping] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [history, setHistory] = useState([]);
  const [toast, setToast] = useState(null);

  const t = translations[lang];
  const singleOutputMode = files.length === 1 || (files.length > 1 && mergeFiles);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setHistory(parsed);
      }
    } catch {
      // Ignore malformed localStorage entries
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore quota errors
    }
  }, [history]);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const addExcelFiles = (incomingList) => {
    setErrorMsg('');
    const incoming = Array.from(incomingList || []);
    if (incoming.length === 0) return;

    const valid = [];
    const rejectedNames = [];
    const oversizedNames = [];

    incoming.forEach((file) => {
      if (!isValidExcelFile(file)) {
        rejectedNames.push(file.name);
      } else if (file.size > MAX_FILE_SIZE_BYTES) {
        oversizedNames.push(file.name);
      } else {
        valid.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file,
          name: file.name,
          size: file.size,
        });
      }
    });

    if (rejectedNames.length > 0) {
      showToast(`Unsupported file skipped: ${rejectedNames[0]}. Only .xlsx and .xls allowed.`, 'error');
    }
    if (oversizedNames.length > 0) {
      showToast(`File exceeds 100 MB limit: ${oversizedNames[0]}`, 'error');
    }

    if (valid.length > 0) {
      setFiles((prev) => [...prev, ...valid]);
      setResultUrls([]);
    }
  };

  const handleFileChange = (e) => {
    addExcelFiles(e.target.files);
    e.target.value = '';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    addExcelFiles(e.dataTransfer.files);
  };

  const removeFile = (id) => {
    setFiles((prev) => prev.filter((item) => item.id !== id));
    setResultUrls([]);
  };

  const clearAllFiles = () => {
    setFiles([]);
    setResultUrls([]);
    setErrorMsg('');
  };

  const resetForAnother = () => {
    setFiles([]);
    setResultUrls([]);
    setErrorMsg('');
    setStatusMessage('');
    setCopiedLink(false);
  };

  const downloadFromUrl = async (url, downloadName) => {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Download failed');
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = downloadName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleDownloadAllZip = async () => {
    if (resultUrls.length < 2) return;
    setIsZipping(true);
    try {
      const zip = new JSZip();
      for (let i = 0; i < resultUrls.length; i++) {
        const res = await fetch(resultUrls[i].url);
        const blob = await res.blob();
        zip.file(resultUrls[i].filename, blob);
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const zipUrl = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = zipUrl;
      a.download = 'MasterPdf_Excel_to_PDF.zip';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(zipUrl);
    } catch {
      showToast('Failed to create ZIP archive. Please download files individually.', 'error');
    } finally {
      setIsZipping(false);
    }
  };

  const handleCopyShareLink = async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      showToast(t.copied, 'success');
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      showToast('Could not copy link automatically.', 'error');
    }
  };

  const handleConvert = async () => {
    setErrorMsg('');

    if (files.length === 0) {
      setErrorMsg('Please upload at least one Excel (.xlsx or .xls) file.');
      return;
    }

    if (singleOutputMode && password) {
      if (password.length < 4) {
        setErrorMsg('Password must be at least 4 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match.');
        return;
      }
    }

    setIsProcessing(true);
    setResultUrls([]);

    try {
      const uploadedUrls = [];
      for (let i = 0; i < files.length; i++) {
        setStatusMessage(`${t.uploading} ${i + 1} / ${files.length}: ${files[i].name}`);
        const blob = await upload(files[i].name, files[i].file, {
          access: 'public',
          handleUploadUrl: '/api/upload',
        });
        uploadedUrls.push(blob.url);
      }

      setStatusMessage(t.converting);

      const apiOptions = {
        merge: files.length > 1 ? mergeFiles : false,
      };

      if (pageSize) apiOptions.pageSize = pageSize;
      if (orientation) apiOptions.orientation = orientation;

      if (singleOutputMode) {
        if (compressOutput) apiOptions.compress = true;
        if (password.trim()) apiOptions.password = password.trim();
        if (watermark.trim()) {
          apiOptions.watermark = watermark.trim();
          apiOptions.watermarkPosition =
            watermarkPosition === 'diagonal' ? 'center' : watermarkPosition;
          apiOptions.watermarkRotation = watermarkPosition === 'diagonal' ? '45' : '0';
          apiOptions.watermarkFontSize = String(watermarkFontSize);
          apiOptions.watermarkOpacity = String(watermarkOpacity);
          apiOptions.watermarkColor = watermarkColor;
        }
      }

      const response = await fetch('/api/master-convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'excel-to-pdf',
          fileUrls: uploadedUrls,
          options: apiOptions,
        }),
      });

      const data = await response.json();

      if (!response.ok || (!data.downloadUrl && !data.downloadUrls)) {
        throw new Error(data.error || 'Excel to PDF conversion failed. Please try again.');
      }

      let formattedResults = [];
      if (Array.isArray(data.downloadUrls) && data.downloadUrls.length > 0) {
        formattedResults = data.downloadUrls.map((url, idx) => ({
          url,
          filename: `${getBaseName(files[idx]?.name || `sheet-${idx + 1}`)}.pdf`,
        }));
      } else {
        const mergedName =
          files.length > 1 ? 'MasterPdf_Merged_Excel.pdf' : `${getBaseName(files[0].name)}.pdf`;
        formattedResults = [{ url: data.downloadUrl, filename: mergedName }];
      }

      setResultUrls(formattedResults);
      showToast('Conversion completed!', 'success');

      const entry = {
        id: Date.now(),
        time: new Date().toLocaleString(),
        files: files.map((f) => f.name),
        outputCount: formattedResults.length,
        merged: files.length > 1 && mergeFiles,
      };
      setHistory((prev) => [entry, ...prev].slice(0, 8));
    } catch (err) {
      const msg = err?.message || 'Conversion failed. Please check your file and try again.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setIsProcessing(false);
      setStatusMessage('');
    }
  };

  return (
    <div className="min-h-screen flex flex-col font-sans bg-[#F5F5F7] text-gray-900">
      <Head>
        <title>Convert Excel to PDF Online Free (XLS & XLSX) | MasterPdf</title>
        <meta
          name="description"
          content="Convert Excel (.xlsx, .xls) spreadsheets to PDF online for free with MasterPdf. Set page size, orientation, merge files, watermark, or password protect."
        />
        <meta name="robots" content="index, follow" />
        <meta property="og:title" content="Convert Excel to PDF Online Free | MasterPdf" />
        <meta
          property="og:description"
          content="Turn XLS and XLSX spreadsheets into print-ready PDF documents with custom page size, orientation, merge, watermark, and encryption options."
        />
        <meta property="og:url" content={PAGE_URL} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="MasterPdf" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Convert Excel to PDF Online Free | MasterPdf" />
        <meta
          name="twitter:description"
          content="Fast, free online Excel (.xlsx & .xls) to PDF converter by MasterPdf."
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdSchema) }}
        />
      </Head>

      <Navbar />

      <main className="flex-grow pt-24 pb-16 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          {/* Header & Language Switcher */}
          <div className="flex flex-col items-center text-center mb-8 relative">
            <div className="self-end mb-2 md:mb-0 md:absolute md:right-0 md:top-0">
              <label className="inline-flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-sm shadow-sm">
                <Globe size={15} className="text-gray-500" />
                <select
                  value={lang}
                  onChange={(e) => setLang(e.target.value)}
                  aria-label="Language"
                  className="bg-transparent outline-none text-gray-800 font-medium cursor-pointer"
                >
                  <option value="en">English</option>
                  <option value="hi">हिन्दी</option>
                </select>
              </label>
            </div>

            <div className="inline-flex items-center gap-2 bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-bold mb-3">
              <FileSpreadsheet size={14} /> XLSX & XLS to PDF
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-3 tracking-tight">
              {t.title}
            </h1>
            <p className="text-base sm:text-lg text-gray-600 max-w-2xl">{t.subtitle}</p>
          </div>

          {/* Converter Workspace */}
          {resultUrls.length > 0 ? (
            <div className="max-w-2xl mx-auto bg-white border border-gray-200 rounded-2xl shadow-sm p-8 text-center mb-16">
              <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 size={36} />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">{t.successTitle}</h2>
              <p className="text-sm text-gray-500 mb-6">
                {resultUrls.length} PDF {resultUrls.length === 1 ? 'file' : 'files'} generated.
              </p>

              <div className="space-y-3 mb-6">
                {resultUrls.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gray-50 border border-gray-200 rounded-xl p-4 text-left"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <FileText size={20} className="text-[#E5322D] shrink-0" />
                      <span className="font-semibold text-sm text-gray-900 truncate">
                        {item.filename}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => downloadFromUrl(item.url, item.filename)}
                        className="inline-flex items-center gap-1.5 bg-[#E5322D] hover:bg-red-700 text-white text-sm font-bold px-4 py-2 rounded-lg transition cursor-pointer"
                      >
                        <Download size={16} /> {t.downloadPdf}
                      </button>
                      {resultUrls.length === 1 && (
                        <button
                          onClick={() => handleCopyShareLink(item.url)}
                          className="inline-flex items-center gap-1.5 bg-white border border-gray-300 hover:bg-gray-100 text-gray-700 text-sm font-medium px-3 py-2 rounded-lg transition cursor-pointer"
                          title={t.copyLink}
                        >
                          {copiedLink ? <Check size={16} className="text-green-600" /> : <Copy size={16} />}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap justify-center gap-3">
                {resultUrls.length > 1 && (
                  <button
                    onClick={handleDownloadAllZip}
                    disabled={isZipping}
                    className="inline-flex items-center gap-2 bg-gray-900 hover:bg-gray-800 text-white font-bold px-6 py-3 rounded-xl transition cursor-pointer disabled:opacity-60"
                  >
                    {isZipping ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
                    {t.downloadAllZip}
                  </button>
                )}
                <button
                  onClick={resetForAnother}
                  className="inline-flex items-center gap-2 bg-white border border-gray-300 hover:bg-gray-100 text-gray-800 font-semibold px-6 py-3 rounded-xl transition cursor-pointer"
                >
                  <RefreshCw size={17} /> {t.convertAnother}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-16">
              {/* Left / Main Dropzone & File List */}
              <div className="lg:col-span-8">
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`bg-white rounded-2xl border-2 transition p-6 min-h-[380px] flex flex-col ${
                    isDragging
                      ? 'border-green-500 bg-green-50/40'
                      : 'border-gray-200 shadow-sm'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    id="excel-file-upload"
                    accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                    multiple
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  {files.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
                      <div className="w-16 h-16 rounded-2xl bg-green-50 text-green-600 flex items-center justify-center mb-5">
                        <FileSpreadsheet size={34} />
                      </div>
                      <label
                        htmlFor="excel-file-upload"
                        className="cursor-pointer bg-[#E5322D] hover:bg-red-700 text-white text-lg font-bold py-4 px-10 rounded-xl inline-flex items-center gap-3 shadow-md hover:shadow-lg transition"
                      >
                        <UploadCloud size={24} /> {t.selectFiles}
                      </label>
                      <p className="mt-4 text-sm text-gray-500">{t.dropHint}</p>
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col">
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-sm font-bold text-gray-800">
                          {files.length} {files.length === 1 ? 'Spreadsheet' : 'Spreadsheets'} selected
                        </span>
                        <div className="flex items-center gap-2">
                          <label
                            htmlFor="excel-file-upload"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-800 cursor-pointer transition"
                          >
                            <Plus size={14} /> {t.addMore}
                          </label>
                          <button
                            onClick={clearAllFiles}
                            className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg text-red-600 hover:bg-red-50 transition cursor-pointer"
                          >
                            <Trash2 size={14} /> {t.clearAll}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1 mb-6">
                        {files.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-3 bg-gray-50 border border-gray-200 rounded-xl p-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-10 h-10 rounded-lg bg-green-100 text-green-700 flex items-center justify-center shrink-0">
                                <FileSpreadsheet size={20} />
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-gray-900 truncate">
                                  {item.name}
                                </p>
                                <p className="text-xs text-gray-500">{formatFileSize(item.size)}</p>
                              </div>
                            </div>
                            <button
                              onClick={() => removeFile(item.id)}
                              className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                              aria-label={`Remove ${item.name}`}
                            >
                              <X size={18} />
                            </button>
                          </div>
                        ))}
                      </div>

                      {errorMsg && (
                        <div className="mb-4 flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-xl">
                          <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                          <span>{errorMsg}</span>
                        </div>
                      )}

                      <div className="mt-auto">
                        <button
                          onClick={handleConvert}
                          disabled={isProcessing}
                          className="w-full flex items-center justify-center gap-2.5 py-4 px-8 rounded-xl bg-[#E5322D] hover:bg-red-700 disabled:bg-gray-400 text-white font-bold text-lg shadow-md transition cursor-pointer"
                        >
                          {isProcessing ? (
                            <>
                              <Loader2 size={22} className="animate-spin" />
                              <span className="truncate">{statusMessage || t.converting}</span>
                            </>
                          ) : (
                            <>
                              {t.convertBtn} <ArrowRight size={22} />
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Recent Conversion History */}
                {history.length > 0 && (
                  <div className="mt-6 bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                        <History size={16} /> {t.history}
                      </h3>
                      <button
                        onClick={() => setHistory([])}
                        className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                      >
                        {t.clearHistory}
                      </button>
                    </div>
                    <ul className="space-y-2 max-h-36 overflow-y-auto text-xs text-gray-600">
                      {history.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-2 bg-gray-50 px-3 py-2 rounded-lg"
                        >
                          <span className="truncate font-medium text-gray-800">
                            {item.files.join(', ')}
                          </span>
                          <span className="shrink-0 text-gray-500">{item.time}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Right Options Sidebar */}
              <aside className="lg:col-span-4">
                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-4">
                  <h2 className="text-base font-bold text-gray-900 flex items-center gap-2 pb-3 border-b border-gray-100">
                    <Settings size={18} className="text-[#E5322D]" /> {t.options}
                  </h2>

                  <div>
                    <label
                      htmlFor="page-size"
                      className="block text-sm font-medium text-gray-700 mb-1.5"
                    >
                      {t.pageSize}
                    </label>
                    <select
                      id="page-size"
                      value={pageSize}
                      onChange={(e) => setPageSize(e.target.value)}
                      className="w-full p-2.5 border border-gray-300 rounded-lg bg-white text-sm outline-none focus:border-[#E5322D]"
                    >
                      <option value="">{t.defaultSize}</option>
                      <option value="a4">A4</option>
                      <option value="letter">Letter</option>
                      <option value="legal">Legal</option>
                      <option value="a3">A3</option>
                      <option value="a5">A5</option>
                      <option value="tabloid">Tabloid</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="page-orientation"
                      className="block text-sm font-medium text-gray-700 mb-1.5"
                    >
                      {t.orientation}
                    </label>
                    <select
                      id="page-orientation"
                      value={orientation}
                      onChange={(e) => setOrientation(e.target.value)}
                      className="w-full p-2.5 border border-gray-300 rounded-lg bg-white text-sm outline-none focus:border-[#E5322D]"
                    >
                      <option value="">{t.defaultOrientation}</option>
                      <option value="portrait">{t.portrait}</option>
                      <option value="landscape">{t.landscape}</option>
                    </select>
                  </div>

                  {files.length > 1 && (
                    <label className="flex items-start gap-2.5 text-sm text-gray-700 cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        checked={mergeFiles}
                        onChange={(e) => setMergeFiles(e.target.checked)}
                        className="mt-0.5 accent-[#E5322D]"
                      />
                      <span className="flex items-center gap-1.5 font-medium">
                        <Layers size={15} className="text-gray-500" /> {t.mergeLabel}
                      </span>
                    </label>
                  )}

                  {!singleOutputMode && files.length > 1 && (
                    <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                      {t.multiFileNote}
                    </p>
                  )}

                  <label
                    className={`flex items-center gap-2.5 text-sm ${
                      singleOutputMode ? 'text-gray-700 cursor-pointer' : 'text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={singleOutputMode ? compressOutput : false}
                      disabled={!singleOutputMode}
                      onChange={(e) => setCompressOutput(e.target.checked)}
                      className="accent-[#E5322D]"
                    />
                    <span className="flex items-center gap-1.5">
                      <Minimize2 size={15} /> {t.compressLabel}
                    </span>
                  </label>

                  {/* Collapsible Security & Watermark */}
                  <button
                    type="button"
                    onClick={() => setShowAdvanced((prev) => !prev)}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg bg-gray-50 hover:bg-gray-100 border border-gray-200 text-sm font-semibold text-gray-800 transition cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Lock size={15} /> {t.advanced}
                    </span>
                    {showAdvanced ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>

                  {showAdvanced && (
                    <div
                      className={`space-y-3 pt-2 ${
                        singleOutputMode ? '' : 'opacity-50 pointer-events-none'
                      }`}
                    >
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">
                          {t.passwordLabel}
                        </label>
                        <input
                          type="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={t.passwordPlaceholder}
                          className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:border-[#E5322D]"
                        />
                      </div>
                      {password && (
                        <div>
                          <label className="block text-xs font-semibold text-gray-600 mb-1">
                            {t.confirmPasswordLabel}
                          </label>
                          <input
                            type="password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder={t.confirmPasswordPlaceholder}
                            className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:border-[#E5322D]"
                          />
                        </div>
                      )}

                      <div className="pt-2 border-t border-gray-100">
                        <label className="block text-xs font-semibold text-gray-600 mb-1">
                          {t.watermarkLabel}
                        </label>
                        <input
                          type="text"
                          value={watermark}
                          onChange={(e) => setWatermark(e.target.value)}
                          placeholder={t.watermarkPlaceholder}
                          className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:border-[#E5322D]"
                        />
                      </div>

                      {watermark.trim() && (
                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-xs font-semibold text-gray-600 mb-1">
                              {t.watermarkPosition}
                            </label>
                            <select
                              value={watermarkPosition}
                              onChange={(e) => setWatermarkPosition(e.target.value)}
                              className="w-full p-2 border border-gray-300 rounded-lg text-xs bg-white"
                            >
                              <option value="diagonal">Diagonal</option>
                              <option value="center">Center</option>
                              <option value="top">Top</option>
                              <option value="bottom">Bottom</option>
                              <option value="left">Left</option>
                              <option value="right">Right</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-gray-600 mb-1">
                              {t.watermarkColor}
                            </label>
                            <input
                              type="color"
                              value={watermarkColor}
                              onChange={(e) => setWatermarkColor(e.target.value)}
                              className="w-full h-9 p-0.5 border border-gray-300 rounded-lg bg-white cursor-pointer"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-gray-600 mb-1">
                              {t.watermarkSize}
                            </label>
                            <input
                              type="number"
                              min={10}
                              max={72}
                              value={watermarkFontSize}
                              onChange={(e) => setWatermarkFontSize(Number(e.target.value) || 24)}
                              className="w-full p-2 border border-gray-300 rounded-lg text-xs bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-gray-600 mb-1">
                              {t.watermarkOpacity}
                            </label>
                            <input
                              type="number"
                              min={5}
                              max={100}
                              value={watermarkOpacity}
                              onChange={(e) => setWatermarkOpacity(Number(e.target.value) || 30)}
                              className="w-full p-2 border border-gray-300 rounded-lg text-xs bg-white"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="pt-3 border-t border-gray-100 flex items-start gap-2 text-xs text-gray-500">
                    <ShieldCheck size={16} className="text-green-600 shrink-0 mt-0.5" />
                    <span>
                      Spreadsheets are processed via temporary cloud storage to preserve Excel formatting, formulas, and tables.
                    </span>
                  </div>
                </div>
              </aside>
            </div>
          )}

          {/* SEO Content Section: How-To */}
          <section className="mb-14">
            <h2 className="text-2xl font-bold text-gray-900 mb-5 text-center">
              How to Convert Excel to PDF Online
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                <span className="inline-flex w-8 h-8 rounded-full bg-red-100 text-[#E5322D] font-bold text-sm items-center justify-center mb-3">
                  1
                </span>
                <h3 className="font-bold text-gray-900 mb-2">Upload Excel Files</h3>
                <p className="text-sm text-gray-600">
                  Drag and drop one or more .xlsx or .xls workbooks into the converter, or click Select Excel files to browse your device.
                </p>
              </div>
              <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                <span className="inline-flex w-8 h-8 rounded-full bg-red-100 text-[#E5322D] font-bold text-sm items-center justify-center mb-3">
                  2
                </span>
                <h3 className="font-bold text-gray-900 mb-2">Choose Layout & Security</h3>
                <p className="text-sm text-gray-600">
                  Pick A4, Letter, Legal, or A3 page size, switch between Portrait and Landscape, merge multiple files, or add a watermark and password.
                </p>
              </div>
              <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                <span className="inline-flex w-8 h-8 rounded-full bg-red-100 text-[#E5322D] font-bold text-sm items-center justify-center mb-3">
                  3
                </span>
                <h3 className="font-bold text-gray-900 mb-2">Convert & Download</h3>
                <p className="text-sm text-gray-600">
                  Click Convert to PDF to generate print-ready output. Download each PDF individually or grab everything at once in a ZIP archive.
                </p>
              </div>
            </div>
          </section>

          {/* SEO Content Section: FAQs */}
          <section className="max-w-4xl mx-auto mb-14">
            <h2 className="text-2xl font-bold text-gray-900 mb-5 text-center">
              Frequently Asked Questions
            </h2>
            <div className="space-y-3">
              {FAQS.map((item, idx) => (
                <details
                  key={idx}
                  className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm group"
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
              Related PDF & Office Tools
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {RELATED_TOOLS.map((tool) => (
                <Link
                  key={tool.href}
                  href={tool.href}
                  className="bg-white border border-gray-200 hover:border-[#E5322D] rounded-xl p-4 shadow-sm transition block"
                >
                  <h3 className="font-bold text-gray-900 text-sm mb-1">{tool.name}</h3>
                  <p className="text-xs text-gray-500">{tool.desc}</p>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </main>

      <Footer />

      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-5 py-3 rounded-xl shadow-lg text-white text-sm font-semibold ${
            toast.type === 'error' ? 'bg-red-600' : 'bg-green-600'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}

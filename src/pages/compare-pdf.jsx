import React, { useState, useEffect, useRef } from 'react';
import Head from 'next/head';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { upload } from '@vercel/blob/client';
import {
  UploadCloud,
  X,
  Columns,
  Sparkles,
  ArrowRight,
  Download,
  Sun,
  Moon,
  History,
  Search,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  Loader2,
} from 'lucide-react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

const ACCEPTED_FORMATS = '.pdf,application/pdf';
const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024;
const STORAGE_KEY = 'masterpdf_compare_history';

const translations = {
  en: {
    title: 'Smart PDF Compare',
    subtitle: 'AI-powered PDF comparison with advanced options',
    upload1: 'Upload Original',
    upload2: 'Upload Modified',
    compare: 'Find Differences',
    analyzing: 'Analyzing...',
    options: 'Comparison Options',
    comparisonType: 'Comparison Type',
    text: 'Text-based',
    semantic: 'Semantic',
    visual: 'Visual',
    pageRange: 'Page Range (e.g., 1-5)',
    ignoreFormatting: 'Ignore Formatting',
    ignoreAnnotations: 'Ignore Annotations',
    ignoreImages: 'Ignore Images',
    inline: 'Inline',
    sideBySide: 'Side-by-Side',
    interleaved: 'Interleaved',
    highlightColors: 'Highlight Colors',
    added: 'Added',
    modified: 'Modified',
    deleted: 'Deleted',
    totalChanges: 'Total Changes',
    additions: 'Additions',
    deletions: 'Deletions',
    exportPdf: 'Export PDF',
    exportDocx: 'Export Word',
    exportHtml: 'Export HTML',
    searchChanges: 'Search changes...',
    history: 'History',
    clearHistory: 'Clear History',
    changeLog: 'Change Log',
    file1: 'Original Document',
    file2: 'Modified Document',
    basic: 'Basic',
    advanced: 'Advanced',
  },
  hi: {
    title: 'स्मार्ट PDF तुलना',
    subtitle: 'उन्नत विकल्पों के साथ AI-संचालित PDF तुलना',
    upload1: 'मूल अपलोड करें',
    upload2: 'संशोधित अपलोड करें',
    compare: 'अंतर खोजें',
    analyzing: 'विश्लेषण हो रहा है...',
    options: 'तुलना विकल्प',
    comparisonType: 'तुलना प्रकार',
    text: 'पाठ-आधारित',
    semantic: 'अर्थपूर्ण',
    visual: 'दृश्य',
    pageRange: 'पेज रेंज (जैसे 1-5)',
    ignoreFormatting: 'फ़ॉर्मेटिंग अनदेखा करें',
    ignoreAnnotations: 'एनोटेशन अनदेखा करें',
    ignoreImages: 'छवियाँ अनदेखा करें',
    inline: 'इनलाइन',
    sideBySide: 'साथ-साथ',
    interleaved: 'इंटरलीव्ड',
    highlightColors: 'हाइलाइट रंग',
    added: 'जोड़ा गया',
    modified: 'संशोधित',
    deleted: 'हटाया गया',
    totalChanges: 'कुल परिवर्तन',
    additions: 'जोड़',
    deletions: 'हटाव',
    exportPdf: 'PDF निर्यात',
    exportDocx: 'Word निर्यात',
    exportHtml: 'HTML निर्यात',
    searchChanges: 'परिवर्तन खोजें...',
    history: 'इतिहास',
    clearHistory: 'इतिहास साफ़ करें',
    changeLog: 'परिवर्तन लॉग',
    file1: 'मूल दस्तावेज़',
    file2: 'संशोधित दस्तावेज़',
    basic: 'मूल',
    advanced: 'उन्नत',
  },
};

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function wrapTextForPdf(text, maxWidth, font, fontSize) {
  const paragraphs = String(text || '').split('\n');
  const lines = [];

  for (const rawLine of paragraphs) {
    const line = rawLine.trim();
    if (!line) {
      lines.push('');
      continue;
    }
    const words = line.split(/\s+/);
    let current = '';

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

export default function ComparePdf() {
  const [file1, setFile1] = useState(null);
  const [file2, setFile2] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [report, setReport] = useState('');
  const [text1, setText1] = useState('');
  const [text2, setText2] = useState('');
  const [meta, setMeta] = useState({});
  const [history, setHistory] = useState([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [toast, setToast] = useState(null);
  const [darkMode, setDarkMode] = useState(false);
  const [lang, setLang] = useState('en');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [layoutMode, setLayoutMode] = useState('sideBySide');
  const [searchTerm, setSearchTerm] = useState('');

  const [options, setOptions] = useState({
    comparisonType: 'text',
    pageRange: '',
    ignoreFormatting: false,
    ignoreAnnotations: false,
    ignoreImages: false,
    highlightAdded: '#dcfce7',
    highlightModified: '#fef9c3',
    highlightDeleted: '#fee2e2',
  });

  const t = translations[lang] || translations.en;
  const fileInput1Ref = useRef(null);
  const fileInput2Ref = useRef(null);
  const progressTimerRef = useRef(null);
  const toastTimerRef = useRef(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setHistory(parsed);
      }
    } catch {
      // Ignore malformed storage
    } finally {
      setHistoryLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!historyLoaded) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history, historyLoaded]);

  useEffect(() => {
    return () => {
      if (progressTimerRef.current) clearInterval(progressTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const isValidPdf = (file) => {
    if (!file) return false;
    const isPdf =
      file.type === 'application/pdf' ||
      file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      showToast('Please upload a valid PDF file.', 'error');
      return false;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      showToast('File exceeds the 100 MB limit.', 'error');
      return false;
    }
    return true;
  };

  const resetResults = () => {
    setReport('');
    setText1('');
    setText2('');
    setMeta({});
  };

  const handleFileChange = (e, fileNum) => {
    const selected = e.target.files?.[0];
    e.target.value = '';
    if (!isValidPdf(selected)) return;

    if (fileNum === 1) setFile1(selected);
    if (fileNum === 2) setFile2(selected);
    resetResults();
  };

  const handleDrop = (e, fileNum) => {
    e.preventDefault();
    e.stopPropagation();
    const dropped = Array.from(e.dataTransfer?.files || [])[0];
    if (!isValidPdf(dropped)) return;

    if (fileNum === 1) setFile1(dropped);
    if (fileNum === 2) setFile2(dropped);
    resetResults();
  };

  const removeFile = (fileNum) => {
    if (fileNum === 1) setFile1(null);
    if (fileNum === 2) setFile2(null);
    resetResults();
  };

  const startProgress = () => {
    if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    setProgress(5);
    progressTimerRef.current = setInterval(() => {
      setProgress((prev) => (prev >= 92 ? prev : prev + 6));
    }, 250);
  };

  const stopProgress = () => {
    if (progressTimerRef.current) {
      clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
  };

  const analyzeComparison = async () => {
    if (!file1 || !file2) {
      showToast('Please upload both PDFs.', 'error');
      return;
    }

    setIsAnalyzing(true);
    resetResults();
    startProgress();

    try {
      const blob1 = await upload(file1.name, file1, {
        access: 'public',
        handleUploadUrl: '/api/upload',
      });
      const blob2 = await upload(file2.name, file2, {
        access: 'public',
        handleUploadUrl: '/api/upload',
      });

      const response = await fetch('/api/master-convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'ai-compare',
          fileUrls: [blob1.url, blob2.url],
          options: {
            comparisonType: options.comparisonType,
            pageRange: options.pageRange,
            ignoreFormatting: options.ignoreFormatting,
            ignoreAnnotations: options.ignoreAnnotations,
            ignoreImages: options.ignoreImages,
          },
        }),
      });

      const data = await response.json();
      if (response.ok && data?.textResult) {
        setReport(data.textResult);
        setText1(data.text1 || '');
        setText2(data.text2 || '');
        setMeta(data.meta || {});
        const newEntry = {
          time: new Date().toLocaleString(),
          files: [file1.name, file2.name],
          type: options.comparisonType,
        };
        setHistory((prev) => [newEntry, ...prev].slice(0, 10));
        showToast('Comparison complete!', 'success');
      } else {
        throw new Error(data?.error || 'Comparison failed');
      }
    } catch (error) {
      console.error(error);
      showToast(error?.message || 'Server connection failed.', 'error');
    } finally {
      stopProgress();
      setProgress(100);
      setIsAnalyzing(false);
      setTimeout(() => setProgress(0), 500);
    }
  };

  const exportReportPdf = async () => {
    if (!report) return;
    try {
      const pdfDoc = await PDFDocument.create();
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const fontSize = 11;
      const lineHeight = 17;
      const margin = 50;
      const pageWidth = 595.28;
      const pageHeight = 841.89;

      const safeReport = report.replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '?');
      const lines = wrapTextForPdf(
        safeReport,
        pageWidth - margin * 2,
        font,
        fontSize
      );

      let page = pdfDoc.addPage([pageWidth, pageHeight]);
      let y = pageHeight - margin;

      page.drawText('PDF Comparison Report', {
        x: margin,
        y,
        size: 18,
        font,
        color: rgb(0.06, 0.09, 0.16),
      });
      y -= 32;

      for (const line of lines) {
        if (y < margin) {
          page = pdfDoc.addPage([pageWidth, pageHeight]);
          y = pageHeight - margin;
        }
        if (line) {
          page.drawText(line, {
            x: margin,
            y,
            size: fontSize,
            font,
            color: rgb(0.12, 0.16, 0.23),
          });
        }
        y -= lineHeight;
      }

      const pdfBytes = await pdfDoc.save();
      downloadBlob(
        new Blob([pdfBytes], { type: 'application/pdf' }),
        'comparison-report.pdf'
      );
    } catch {
      showToast('Failed to export PDF report.', 'error');
    }
  };

  const exportReportDocx = async () => {
    if (!report) return;
    try {
      const { Document, Packer, Paragraph, HeadingLevel } = await import('docx');
      const doc = new Document({
        sections: [
          {
            children: [
              new Paragraph({
                text: 'Comparison Report',
                heading: HeadingLevel.HEADING_1,
              }),
              ...report.split('\n').map((line) => new Paragraph({ text: line })),
            ],
          },
        ],
      });
      const blob = await Packer.toBlob(doc);
      downloadBlob(blob, 'comparison-report.docx');
    } catch {
      showToast('Failed to export Word report.', 'error');
    }
  };

  const exportReportHtml = () => {
    if (!report) return;
    const escaped = report
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
    const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8" /><title>Comparison Report</title></head><body><pre style="white-space:pre-wrap;font-family:sans-serif">${escaped}</pre></body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    downloadBlob(blob, 'comparison-report.html');
  };

  const filterLines = (text) => {
    const lines = String(text || '').split('\n');
    const q = searchTerm.trim().toLowerCase();
    if (!q) return lines;
    return lines.filter((line) => line.toLowerCase().includes(q));
  };

  const highlightDiff = (text, type) => {
    const lines = filterLines(text).slice(0, 60);
    if (lines.length === 0) {
      return <p className="text-xs text-gray-500">No matching lines.</p>;
    }
    return lines.map((line, i) => (
      <div
        key={i}
        className="text-xs px-2 py-0.5 rounded mb-0.5 break-words"
        style={{
          backgroundColor:
            type === 'added'
              ? options.highlightAdded
              : type === 'deleted'
              ? options.highlightDeleted
              : 'transparent',
        }}
      >
        {line || ' '}
      </div>
    ));
  };

  const filteredReport = filterLines(report).join('\n');

  return (
    <div
      className={`min-h-screen flex flex-col font-sans ${
        darkMode ? 'dark bg-gray-900 text-white' : 'bg-[#F5F5F7] text-gray-900'
      }`}
    >
      <Head>
        <title>Compare PDF Files Online Free | AI PDF Comparison | MasterPdf</title>
        <meta
          name="description"
          content="Easily compare two PDF files online for free. Use AI to detect text differences, additions, and deletions instantly."
        />
      </Head>

      <Navbar />

      <main className="flex-grow flex flex-col p-4 sm:p-6 mt-16 mb-10">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full text-xs font-bold mb-4">
            <Sparkles size={14} /> AI Powered
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold mb-2">{t.title}</h1>
          <p className="text-base sm:text-lg opacity-80">{t.subtitle}</p>
        </div>

        {/* Toolbar */}
        <div className="flex justify-end w-full max-w-7xl mx-auto mb-4 gap-2">
          <button
            type="button"
            onClick={() => setDarkMode((prev) => !prev)}
            aria-label="Toggle dark mode"
            className="p-2 rounded-full bg-white dark:bg-gray-800 shadow cursor-pointer"
          >
            {darkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            aria-label="Language"
            className="p-2 rounded-lg border bg-white dark:bg-gray-800"
          >
            <option value="en">English</option>
            <option value="hi">हिन्दी</option>
          </select>
        </div>

        <div className="flex flex-col md:flex-row gap-6 w-full max-w-7xl mx-auto">
          {/* Sidebar */}
          <aside
            className={`md:w-72 w-full p-4 rounded-2xl border shadow-sm self-start ${
              darkMode
                ? 'bg-gray-800 border-gray-700'
                : 'bg-white border-gray-200'
            }`}
          >
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <SlidersHorizontal size={18} /> {t.options}
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  {t.comparisonType}
                </label>
                <select
                  value={options.comparisonType}
                  onChange={(e) =>
                    setOptions({ ...options, comparisonType: e.target.value })
                  }
                  className="w-full p-2 border rounded bg-white dark:bg-gray-900"
                >
                  <option value="text">{t.text}</option>
                  <option value="semantic">{t.semantic}</option>
                  <option value="visual">{t.visual}</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">{t.pageRange}</label>
                <input
                  type="text"
                  value={options.pageRange}
                  onChange={(e) =>
                    setOptions({ ...options, pageRange: e.target.value })
                  }
                  placeholder="e.g., 1-5"
                  className="w-full p-2 border rounded bg-white dark:bg-gray-900"
                />
              </div>

              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={options.ignoreFormatting}
                  onChange={(e) =>
                    setOptions({ ...options, ignoreFormatting: e.target.checked })
                  }
                />
                {t.ignoreFormatting}
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={options.ignoreAnnotations}
                  onChange={(e) =>
                    setOptions({ ...options, ignoreAnnotations: e.target.checked })
                  }
                />
                {t.ignoreAnnotations}
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={options.ignoreImages}
                  onChange={(e) =>
                    setOptions({ ...options, ignoreImages: e.target.checked })
                  }
                />
                {t.ignoreImages}
              </label>

              <button
                type="button"
                onClick={() => setShowAdvanced((prev) => !prev)}
                className="mt-2 w-full flex items-center justify-center gap-2 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 cursor-pointer"
              >
                {showAdvanced ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                {showAdvanced ? t.basic : t.advanced}
              </button>

              {showAdvanced && (
                <div className="space-y-3 pt-1">
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      {t.highlightColors} - {t.added}
                    </label>
                    <input
                      type="color"
                      value={options.highlightAdded}
                      onChange={(e) =>
                        setOptions({ ...options, highlightAdded: e.target.value })
                      }
                      className="w-full h-10 p-1 border rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      {t.highlightColors} - {t.modified}
                    </label>
                    <input
                      type="color"
                      value={options.highlightModified}
                      onChange={(e) =>
                        setOptions({ ...options, highlightModified: e.target.value })
                      }
                      className="w-full h-10 p-1 border rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      {t.highlightColors} - {t.deleted}
                    </label>
                    <input
                      type="color"
                      value={options.highlightDeleted}
                      onChange={(e) =>
                        setOptions({ ...options, highlightDeleted: e.target.value })
                      }
                      className="w-full h-10 p-1 border rounded"
                    />
                  </div>
                </div>
              )}
            </div>
          </aside>

          {/* Main Area */}
          <div className="flex-1 min-w-0">
            <div
              className={`rounded-2xl shadow-sm border p-6 min-h-[450px] flex flex-col ${
                darkMode
                  ? 'bg-gray-800 border-gray-700'
                  : 'bg-white border-gray-200'
              }`}
            >
              {/* Upload Section */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => handleDrop(e, 1)}
                  className={`border-2 ${
                    file1
                      ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/30'
                      : 'border-dashed border-gray-300 bg-gray-50 dark:bg-gray-900'
                  } rounded-xl p-6 flex flex-col items-center justify-center text-center relative transition`}
                >
                  {file1 ? (
                    <>
                      <button
                        type="button"
                        onClick={() => removeFile(1)}
                        aria-label="Remove original file"
                        className="absolute top-3 right-3 text-gray-400 hover:text-red-500 cursor-pointer"
                      >
                        <X size={20} />
                      </button>
                      <Sparkles size={40} className="text-indigo-500 mb-2 opacity-80" />
                      <p className="font-bold text-sm truncate max-w-full">{file1.name}</p>
                      <p className="text-xs opacity-60 mt-1">{t.file1}</p>
                    </>
                  ) : (
                    <>
                      <input
                        type="file"
                        accept={ACCEPTED_FORMATS}
                        onChange={(e) => handleFileChange(e, 1)}
                        className="hidden"
                        ref={fileInput1Ref}
                      />
                      <button
                        type="button"
                        onClick={() => fileInput1Ref.current?.click()}
                        className="cursor-pointer bg-gray-800 hover:bg-black text-white px-6 py-3 rounded-lg font-bold flex items-center gap-2 transition"
                      >
                        <UploadCloud size={20} /> {t.upload1}
                      </button>
                      <p className="text-xs opacity-60 mt-3">{t.file1}</p>
                    </>
                  )}
                </div>

                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => handleDrop(e, 2)}
                  className={`border-2 ${
                    file2
                      ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/30'
                      : 'border-dashed border-gray-300 bg-gray-50 dark:bg-gray-900'
                  } rounded-xl p-6 flex flex-col items-center justify-center text-center relative transition`}
                >
                  {file2 ? (
                    <>
                      <button
                        type="button"
                        onClick={() => removeFile(2)}
                        aria-label="Remove modified file"
                        className="absolute top-3 right-3 text-gray-400 hover:text-red-500 cursor-pointer"
                      >
                        <X size={20} />
                      </button>
                      <Columns size={40} className="text-indigo-500 mb-2 opacity-80" />
                      <p className="font-bold text-sm truncate max-w-full">{file2.name}</p>
                      <p className="text-xs opacity-60 mt-1">{t.file2}</p>
                    </>
                  ) : (
                    <>
                      <input
                        type="file"
                        accept={ACCEPTED_FORMATS}
                        onChange={(e) => handleFileChange(e, 2)}
                        className="hidden"
                        ref={fileInput2Ref}
                      />
                      <button
                        type="button"
                        onClick={() => fileInput2Ref.current?.click()}
                        className="cursor-pointer bg-[#E5322D] hover:bg-red-700 text-white px-6 py-3 rounded-lg font-bold flex items-center gap-2 transition"
                      >
                        <UploadCloud size={20} /> {t.upload2}
                      </button>
                      <p className="text-xs opacity-60 mt-3">{t.file2}</p>
                    </>
                  )}
                </div>
              </div>

              {!report && (
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={analyzeComparison}
                    disabled={!file1 || !file2 || isAnalyzing}
                    className="w-full max-w-md flex items-center justify-center gap-2 px-8 py-4 rounded-xl text-white font-bold text-lg transition shadow-md bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 cursor-pointer"
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="animate-spin" size={24} /> {t.analyzing}{' '}
                        {progress}%
                      </>
                    ) : (
                      <>
                        {t.compare} <ArrowRight size={24} />
                      </>
                    )}
                  </button>
                </div>
              )}

              {isAnalyzing && (
                <div className="w-full bg-gray-200 rounded-full h-2 mt-4">
                  <div
                    className="bg-indigo-500 h-2 rounded-full transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              )}

              {report && (
                <div className="mt-4 flex flex-col gap-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="bg-indigo-50 dark:bg-indigo-950/40 p-3 rounded-lg text-center">
                      <p className="text-2xl font-bold text-indigo-600">
                        {meta.totalChanges || 0}
                      </p>
                      <p className="text-xs opacity-70">{t.totalChanges}</p>
                    </div>
                    <div className="bg-green-50 dark:bg-green-950/40 p-3 rounded-lg text-center">
                      <p className="text-2xl font-bold text-green-600">
                        {meta.additions || 0}
                      </p>
                      <p className="text-xs opacity-70">{t.additions}</p>
                    </div>
                    <div className="bg-red-50 dark:bg-red-950/40 p-3 rounded-lg text-center">
                      <p className="text-2xl font-bold text-red-600">
                        {meta.deletions || 0}
                      </p>
                      <p className="text-xs opacity-70">{t.deletions}</p>
                    </div>
                    <div className="bg-gray-50 dark:bg-gray-900 p-3 rounded-lg text-center">
                      <p className="text-lg font-bold">
                        {new Date().toLocaleDateString()}
                      </p>
                      <p className="text-xs opacity-70">Date</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {['inline', 'sideBySide', 'interleaved'].map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setLayoutMode(mode)}
                        className={`px-3 py-1 rounded-lg text-sm font-semibold cursor-pointer ${
                          layoutMode === mode
                            ? 'bg-indigo-600 text-white'
                            : 'bg-gray-200 dark:bg-gray-700'
                        }`}
                      >
                        {t[mode]}
                      </button>
                    ))}
                  </div>

                  <div className="relative">
                    <Search size={16} className="absolute left-3 top-3 text-gray-400" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder={t.searchChanges}
                      className="w-full pl-10 p-2 border rounded-lg bg-white dark:bg-gray-900"
                    />
                  </div>

                  <div
                    className={`border rounded-xl p-4 ${
                      layoutMode === 'sideBySide'
                        ? 'grid grid-cols-1 md:grid-cols-2 gap-4'
                        : ''
                    }`}
                  >
                    {layoutMode === 'sideBySide' && (text1 || text2) ? (
                      <>
                        <div>
                          <h3 className="font-bold mb-2 text-sm">{t.file1}</h3>
                          <div className="bg-gray-50 dark:bg-gray-900 p-3 rounded-lg max-h-80 overflow-y-auto">
                            {highlightDiff(text1, 'deleted')}
                          </div>
                        </div>
                        <div>
                          <h3 className="font-bold mb-2 text-sm">{t.file2}</h3>
                          <div className="bg-gray-50 dark:bg-gray-900 p-3 rounded-lg max-h-80 overflow-y-auto">
                            {highlightDiff(text2, 'added')}
                          </div>
                        </div>
                      </>
                    ) : (
                      <div>
                        <h3 className="font-bold mb-2 text-sm">{t.changeLog}</h3>
                        <div className="bg-gray-50 dark:bg-gray-900 p-3 rounded-lg max-h-80 overflow-y-auto">
                          <div className="whitespace-pre-wrap text-sm">
                            {filteredReport || 'No matching changes.'}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={exportReportPdf}
                      className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 cursor-pointer"
                    >
                      <Download size={16} /> {t.exportPdf}
                    </button>
                    <button
                      type="button"
                      onClick={exportReportDocx}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 cursor-pointer"
                    >
                      <Download size={16} /> {t.exportDocx}
                    </button>
                    <button
                      type="button"
                      onClick={exportReportHtml}
                      className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 cursor-pointer"
                    >
                      <Download size={16} /> {t.exportHtml}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {history.length > 0 && (
              <div className="mt-6 border-t pt-4">
                <div className="flex justify-between items-center mb-2">
                  <h3 className="font-bold flex items-center gap-2">
                    <History size={18} /> {t.history}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setHistory([])}
                    className="text-red-500 text-sm hover:underline cursor-pointer"
                  >
                    {t.clearHistory}
                  </button>
                </div>
                <ul className="space-y-2 max-h-40 overflow-y-auto">
                  {history.map((item, idx) => (
                    <li
                      key={`${item.time}-${idx}`}
                      className="flex justify-between items-center text-sm bg-gray-50 dark:bg-gray-700 p-2 rounded"
                    >
                      <span>
                        {Array.isArray(item.files) ? item.files.join(' vs ') : ''}{' '}
                        <span className="opacity-50">
                          ({item.type}, {item.time})
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />

      {toast && (
        <div
          className={`fixed bottom-4 right-4 p-4 rounded-lg shadow-lg text-white z-50 ${
            toast.type === 'error' ? 'bg-red-500' : 'bg-green-500'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}

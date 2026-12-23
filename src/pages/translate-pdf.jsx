import React, { useState, useEffect, useRef } from 'react';
import Head from 'next/head';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { upload } from '@vercel/blob/client';
import {
  UploadCloud, FileText, X, Languages, Copy, CheckCircle2,
  ArrowRight, Download, Trash2, Plus, Sun, Moon, History, MessageCircle,
  Send, Volume2, Square, Loader2, SlidersHorizontal, ChevronDown, ChevronUp,
  Target, BarChart3, ThumbsUp, ThumbsDown, Minus
} from 'lucide-react';

const ACCEPTED_FORMATS = '.pdf,application/pdf';
const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024;
const STORAGE_KEY = 'masterpdf_translate_history';

const SPEECH_LANG_MAP = {
  Hindi: 'hi-IN',
  English: 'en-US',
  Spanish: 'es-ES',
  French: 'fr-FR',
  German: 'de-DE',
  Chinese: 'zh-CN',
  Arabic: 'ar-SA',
  Japanese: 'ja-JP',
  Russian: 'ru-RU',
  Portuguese: 'pt-PT',
  Bengali: 'bn-IN',
  Marathi: 'mr-IN',
  Telugu: 'te-IN',
  Tamil: 'ta-IN',
  Urdu: 'ur-PK',
};

const LANGUAGES = [
  'Hindi', 'English', 'Spanish', 'French', 'German', 'Chinese',
  'Arabic', 'Japanese', 'Russian', 'Portuguese', 'Bengali', 'Marathi',
  'Telugu', 'Tamil', 'Urdu'
];

const translations = {
  en: {
    title: 'AI PDF Translator',
    subtitle: 'Translate documents into multiple languages with advanced AI.',
    upload: 'Drag & drop PDF here or',
    browse: 'Browse Files',
    targetLang: 'Target Language',
    sourceLang: 'Source Language',
    autoDetect: 'Auto-detect',
    pageRange: 'Page Range (e.g., 1-5)',
    ocr: 'Enable OCR (Scanned PDFs)',
    tone: 'Translation Tone',
    formal: 'Formal',
    casual: 'Casual',
    technical: 'Technical',
    simple: 'Simple',
    glossary: 'Glossary (optional)',
    translate: 'Translate Document',
    processing: 'Translating...',
    copy: 'Copy Text',
    copied: 'Copied!',
    downloadTxt: 'Download .txt',
    downloadMd: 'Download .md',
    exportDocx: 'Export Word',
    exportPdf: 'Export PDF',
    sideBySide: 'Side-by-Side View',
    chat: 'Ask Follow-up',
    history: 'History',
    clearHistory: 'Clear History',
    confidence: 'Confidence Score',
    sentiment: 'Sentiment Analysis',
    invalidFile: 'Please upload a valid PDF file.',
    fileTooLarge: 'Each PDF must be 50 MB or smaller.',
    error: 'Something went wrong. Please try again.',
  },
  hi: {
    title: 'AI PDF अनुवादक',
    subtitle: 'उन्नत AI के साथ दस्तावेज़ों को कई भाषाओं में अनुवाद करें।',
    upload: 'PDF यहाँ खींचें या',
    browse: 'फ़ाइलें चुनें',
    targetLang: 'लक्षित भाषा',
    sourceLang: 'स्रोत भाषा',
    autoDetect: 'स्वतः पता लगाएं',
    pageRange: 'पेज रेंज (जैसे 1-5)',
    ocr: 'OCR सक्षम करें (स्कैन की गई PDF)',
    tone: 'अनुवाद का स्वर',
    formal: 'औपचारिक',
    casual: 'अनौपचारिक',
    technical: 'तकनीकी',
    simple: 'सरल',
    glossary: 'शब्दावली (वैकल्पिक)',
    translate: 'दस्तावेज़ का अनुवाद करें',
    processing: 'अनुवाद हो रहा है...',
    copy: 'टेक्स्ट कॉपी करें',
    copied: 'कॉपी हो गया!',
    downloadTxt: '.txt डाउनलोड करें',
    downloadMd: '.md डाउनलोड करें',
    exportDocx: 'Word निर्यात',
    exportPdf: 'PDF निर्यात',
    sideBySide: 'साथ-साथ दृश्य',
    chat: 'प्रश्न पूछें',
    history: 'इतिहास',
    clearHistory: 'इतिहास साफ़ करें',
    confidence: 'विश्वास स्कोर',
    sentiment: 'भावना विश्लेषण',
    invalidFile: 'कृपया एक मान्य PDF फ़ाइल अपलोड करें।',
    fileTooLarge: 'प्रत्येक PDF 50 MB या उससे छोटी होनी चाहिए।',
    error: 'कुछ गड़बड़ हुई। कृपया पुनः प्रयास करें।',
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

export default function TranslatePdf() {
  const [files, setFiles] = useState([]);
  const [fileUrls, setFileUrls] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [translation, setTranslation] = useState('');
  const [originalText, setOriginalText] = useState('');
  const [copied, setCopied] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [lang, setLang] = useState('en');
  const [history, setHistory] = useState([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [toast, setToast] = useState(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showSideBySide, setShowSideBySide] = useState(false);
  const [chatMessage, setChatMessage] = useState('');
  const [chatResponse, setChatResponse] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [meta, setMeta] = useState({});

  const [options, setOptions] = useState({
    targetLanguage: 'Hindi',
    sourceLanguage: 'auto',
    pageRange: '',
    ocrEnabled: false,
    tone: 'formal',
    glossary: '',
    confidence: false,
    sentiment: false,
  });

  const fileInputRef = useRef(null);
  const progressTimerRef = useRef(null);
  const toastTimerRef = useRef(null);
  const t = translations[lang] || translations.en;

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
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
      // Ignore quota errors
    }
  }, [history, historyLoaded]);

  useEffect(() => {
    return () => {
      if (progressTimerRef.current) clearInterval(progressTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const validateFile = (file) => {
    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      showToast(t.invalidFile, 'error');
      return false;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      showToast(t.fileTooLarge, 'error');
      return false;
    }
    return true;
  };

  const addFiles = (incomingFiles) => {
    const valid = Array.from(incomingFiles || []).filter(validateFile);
    if (valid.length > 0) {
      setFiles((prev) => [...prev, ...valid]);
      setFileUrls([]);
      setTranslation('');
      setOriginalText('');
      setChatResponse('');
      setMeta({});
    }
  };

  const handleFileChange = (e) => {
    addFiles(e.target.files);
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addFiles(e.dataTransfer?.files);
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setFileUrls([]);
    setTranslation('');
    setOriginalText('');
    setChatResponse('');
    setMeta({});
  };

  const clearAll = () => {
    setFiles([]);
    setFileUrls([]);
    setTranslation('');
    setOriginalText('');
    setChatResponse('');
    setMeta({});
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

  const handleTranslate = async () => {
    if (files.length === 0) {
      showToast(t.invalidFile, 'error');
      return;
    }

    setIsProcessing(true);
    setTranslation('');
    setChatResponse('');
    startProgress();

    try {
      const urls = [];
      for (const file of files) {
        const blob = await upload(file.name, file, {
          access: 'public',
          handleUploadUrl: '/api/upload',
        });
        urls.push(blob.url);
      }
      setFileUrls(urls);

      const response = await fetch('/api/master-convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'translate-pdf',
          fileUrls: urls,
          options,
        }),
      });
      const data = await response.json();

      if (response.ok && data.textResult) {
        setTranslation(data.textResult);
        setOriginalText(data.sourceText || data.originalText || '');
        setMeta(data.meta || {});
        const newEntry = {
          time: new Date().toLocaleString(),
          files: files.map((f) => f.name),
          language: options.targetLanguage,
        };
        setHistory((prev) => [newEntry, ...prev].slice(0, 10));
        showToast('Translation complete!');
      } else {
        throw new Error(data.error || 'Translation failed');
      }
    } catch (error) {
      console.error(error);
      showToast(error?.message || t.error, 'error');
    } finally {
      stopProgress();
      setProgress(100);
      setIsProcessing(false);
      setTimeout(() => setProgress(0), 500);
    }
  };

  const handleCopy = async () => {
    if (!translation) return;
    try {
      await navigator.clipboard.writeText(translation);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Copy failed. Please select and copy manually.', 'error');
    }
  };

  const downloadText = (format) => {
    if (!translation) return;
    const isMd = format === 'md';
    const blob = new Blob([translation], {
      type: isMd ? 'text/markdown;charset=utf-8' : 'text/plain;charset=utf-8',
    });
    downloadBlob(blob, `translated.${isMd ? 'md' : 'txt'}`);
  };

  const exportDocx = async () => {
    if (!translation) return;
    try {
      const { Document, Packer, Paragraph, HeadingLevel } = await import('docx');
      const doc = new Document({
        sections: [
          {
            children: [
              new Paragraph({ text: 'Translated Document', heading: HeadingLevel.HEADING_1 }),
              ...translation.split('\n').map((line) => new Paragraph({ text: line })),
            ],
          },
        ],
      });
      const blob = await Packer.toBlob(doc);
      downloadBlob(blob, 'translated.docx');
    } catch {
      showToast('Failed to export Word document.', 'error');
    }
  };

  const exportPdf = async () => {
    if (!translation) return;
    try {
      const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
      const pdfDoc = await PDFDocument.create();
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const fontSize = 11;
      const lineHeight = 17;
      const margin = 50;
      const pageWidth = 595.28;
      const pageHeight = 841.89;

      const safeText = translation.replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '?');
      const lines = wrapTextForPdf(safeText, pageWidth - margin * 2, font, fontSize);

      let page = pdfDoc.addPage([pageWidth, pageHeight]);
      let y = pageHeight - margin;

      page.drawText('Translated Document', {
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
      downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'translated.pdf');
    } catch {
      showToast('Failed to export PDF.', 'error');
    }
  };

  const speak = () => {
    if (!translation || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(translation);
    utterance.lang = SPEECH_LANG_MAP[options.targetLanguage] || 'en-US';
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
    setIsSpeaking(true);
  };

  const handleChat = async () => {
    const question = chatMessage.trim();
    if (!question || fileUrls.length === 0 || isChatLoading) return;

    setIsChatLoading(true);
    try {
      const response = await fetch('/api/master-convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'ai-doc-chat',
          fileUrls,
          question,
          options: { language: options.targetLanguage },
        }),
      });
      const data = await response.json();
      if (response.ok && data.textResult) {
        setChatResponse(data.textResult);
        setChatMessage('');
      } else {
        setChatResponse(data.error || 'AI could not answer.');
      }
    } catch {
      setChatResponse('Error connecting to AI.');
    } finally {
      setIsChatLoading(false);
    }
  };

  return (
    <div
      className={`min-h-screen flex flex-col font-sans ${darkMode ? 'dark bg-gray-900 text-white' : 'bg-[#F5F5F7] text-gray-900'}`}
    >
      <Head>
        <title>{t.title} - MasterPdf</title>
        <meta
          name="description"
          content="Translate PDF documents into multiple languages using AI."
        />
      </Head>

      <Navbar />

      <main className="flex-grow flex flex-col p-4 sm:p-6 mt-16 mb-10">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-bold mb-4">
            <Languages size={14} /> AI Translation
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
            aria-label="UI language"
            className="p-2 rounded-lg border bg-white dark:bg-gray-800"
          >
            <option value="en">English</option>
            <option value="hi">हिन्दी</option>
          </select>
        </div>

        <div className="flex flex-col md:flex-row gap-6 w-full max-w-7xl mx-auto">
          {/* Sidebar - Options */}
          <aside
            className={`md:w-72 w-full p-4 rounded-2xl border shadow-sm self-start ${
              darkMode
                ? 'bg-gray-800 border-gray-700'
                : 'bg-white border-gray-200'
            }`}
          >
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <SlidersHorizontal size={18} /> Options
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">{t.targetLang}</label>
                <select
                  value={options.targetLanguage}
                  onChange={(e) =>
                    setOptions({ ...options, targetLanguage: e.target.value })
                  }
                  className="w-full p-2 border rounded bg-white dark:bg-gray-900"
                >
                  {LANGUAGES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">{t.sourceLang}</label>
                <select
                  value={options.sourceLanguage}
                  onChange={(e) =>
                    setOptions({ ...options, sourceLanguage: e.target.value })
                  }
                  className="w-full p-2 border rounded bg-white dark:bg-gray-900"
                >
                  <option value="auto">{t.autoDetect}</option>
                  {LANGUAGES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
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
                  checked={options.ocrEnabled}
                  onChange={(e) =>
                    setOptions({ ...options, ocrEnabled: e.target.checked })
                  }
                />
                {t.ocr}
              </label>

              <div>
                <label className="block text-sm font-medium mb-1">{t.tone}</label>
                <select
                  value={options.tone}
                  onChange={(e) => setOptions({ ...options, tone: e.target.value })}
                  className="w-full p-2 border rounded bg-white dark:bg-gray-900"
                >
                  <option value="formal">{t.formal}</option>
                  <option value="casual">{t.casual}</option>
                  <option value="technical">{t.technical}</option>
                  <option value="simple">{t.simple}</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">{t.glossary}</label>
                <input
                  type="text"
                  value={options.glossary}
                  onChange={(e) =>
                    setOptions({ ...options, glossary: e.target.value })
                  }
                  placeholder="e.g., Invoice=Chalan"
                  className="w-full p-2 border rounded bg-white dark:bg-gray-900"
                />
              </div>

              <button
                type="button"
                onClick={() => setShowAdvanced((prev) => !prev)}
                className="mt-2 w-full flex items-center justify-center gap-2 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 cursor-pointer"
              >
                {showAdvanced ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                {showAdvanced ? 'Basic' : 'Advanced'}
              </button>

              {showAdvanced && (
                <div className="space-y-3 pt-1">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={options.confidence}
                      onChange={(e) =>
                        setOptions({ ...options, confidence: e.target.checked })
                      }
                    />
                    <BarChart3 size={16} /> {t.confidence}
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={options.sentiment}
                      onChange={(e) =>
                        setOptions({ ...options, sentiment: e.target.checked })
                      }
                    />
                    <Target size={16} /> {t.sentiment}
                  </label>
                </div>
              )}
            </div>
          </aside>

          {/* Main Area */}
          <div className="flex-1 min-w-0">
            <div
              className={`rounded-2xl shadow-sm border p-6 min-h-[500px] flex flex-col ${
                darkMode
                  ? 'bg-gray-800 border-gray-700'
                  : 'bg-white border-gray-200'
              }`}
            >
              <input
                id="ai-file-upload"
                type="file"
                accept={ACCEPTED_FORMATS}
                onChange={handleFileChange}
                multiple
                className="hidden"
                ref={fileInputRef}
              />

              {files.length === 0 ? (
                <div
                  onDragEnter={(e) => e.preventDefault()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleDrop}
                  className={`border-2 border-dashed rounded-xl p-10 text-center transition ${
                    darkMode
                      ? 'border-gray-600 hover:border-blue-400'
                      : 'border-gray-300 hover:border-blue-500'
                  }`}
                >
                  <label
                    htmlFor="ai-file-upload"
                    className="cursor-pointer w-full h-full block"
                  >
                    <UploadCloud size={48} className="text-blue-500 mx-auto mb-3" />
                    <span className="text-lg font-semibold block">{t.upload}</span>
                    <span className="bg-[#E5322D] text-white px-8 py-3 rounded-xl font-bold shadow hover:bg-red-700 transition inline-block mt-4">
                      {t.browse}
                    </span>
                  </label>
                  <p className="text-xs mt-3 opacity-60">Max 50 MB per PDF</p>
                </div>
              ) : (
                <div className="w-full">
                  <div className="flex justify-between items-center mb-4">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center gap-2 bg-blue-500 text-white px-3 py-2 rounded-lg hover:bg-blue-600 cursor-pointer"
                    >
                      <Plus size={18} /> {files.length} Selected
                    </button>
                    <button
                      type="button"
                      onClick={clearAll}
                      className="text-red-500 hover:text-red-700 flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 size={16} /> Clear All
                    </button>
                  </div>

                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {files.map((file, index) => (
                      <div
                        key={`${file.name}-${index}`}
                        className={`flex items-center justify-between p-3 rounded-lg border ${
                          darkMode ? 'border-gray-600' : 'border-gray-200'
                        } bg-gray-50 dark:bg-gray-700`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <FileText size={24} className="text-[#E5322D] shrink-0" />
                          <span className="font-semibold text-sm truncate">
                            {file.name}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFile(index)}
                          aria-label={`Remove ${file.name}`}
                          className="text-gray-500 hover:text-red-500 cursor-pointer"
                        >
                          <X size={18} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {files.length > 0 && (
                <div className="mt-6">
                  <button
                    type="button"
                    onClick={handleTranslate}
                    disabled={isProcessing}
                    className="w-full flex items-center justify-center gap-2 px-8 py-4 rounded-xl text-white font-bold text-lg bg-[#E5322D] hover:bg-red-700 disabled:bg-gray-400 cursor-pointer"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="animate-spin" size={24} /> {t.processing}{' '}
                        {progress}%
                      </>
                    ) : (
                      <>
                        {t.translate} <ArrowRight size={24} />
                      </>
                    )}
                  </button>
                  {isProcessing && (
                    <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                      <div
                        className="bg-[#E5322D] h-2 rounded-full transition-all"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  )}
                </div>
              )}

              {translation && (
                <div className="mt-6 flex-1">
                  <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
                    <h3 className="text-xl font-bold">Output Result</h3>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={handleCopy}
                        className="flex items-center gap-1 text-sm font-semibold text-gray-600 dark:text-gray-300 hover:text-[#E5322D] cursor-pointer"
                      >
                        {copied ? (
                          <>
                            <CheckCircle2 size={16} className="text-green-500" />{' '}
                            {t.copied}
                          </>
                        ) : (
                          <>
                            <Copy size={16} /> {t.copy}
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadText('txt')}
                        title={t.downloadTxt}
                        className="text-gray-600 dark:text-gray-300 hover:text-[#E5322D] cursor-pointer"
                      >
                        <Download size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadText('md')}
                        title={t.downloadMd}
                        className="text-xs font-bold px-2 py-1 rounded border border-gray-300 dark:border-gray-600 hover:text-[#E5322D] cursor-pointer"
                      >
                        MD
                      </button>
                      <button
                        type="button"
                        onClick={exportDocx}
                        title={t.exportDocx}
                        className="text-xs font-bold px-2 py-1 rounded border border-gray-300 dark:border-gray-600 hover:text-[#E5322D] cursor-pointer"
                      >
                        DOCX
                      </button>
                      <button
                        type="button"
                        onClick={exportPdf}
                        title={t.exportPdf}
                        className="text-xs font-bold px-2 py-1 rounded border border-gray-300 dark:border-gray-600 hover:text-[#E5322D] cursor-pointer"
                      >
                        PDF
                      </button>
                      <button
                        type="button"
                        onClick={speak}
                        title={isSpeaking ? 'Stop' : 'Listen'}
                        className="text-gray-600 dark:text-gray-300 hover:text-[#E5322D] cursor-pointer"
                      >
                        {isSpeaking ? <Square size={16} /> : <Volume2 size={16} />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowSideBySide((prev) => !prev)}
                    className="mb-3 text-sm font-semibold text-blue-600 cursor-pointer"
                  >
                    {t.sideBySide} {showSideBySide ? '▲' : '▼'}
                  </button>

                  {showSideBySide ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="bg-gray-50 dark:bg-gray-900 border rounded-xl p-4 overflow-y-auto max-h-80">
                        <h4 className="font-bold mb-2">Original (Extracted)</h4>
                        <p className="text-sm whitespace-pre-wrap">
                          {originalText || 'Source text not returned by backend.'}
                        </p>
                      </div>
                      <div className="bg-gray-50 dark:bg-gray-900 border rounded-xl p-4 overflow-y-auto max-h-80">
                        <h4 className="font-bold mb-2">Translated</h4>
                        <p className="text-sm whitespace-pre-wrap">{translation}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-gray-50 dark:bg-gray-900 border rounded-xl p-6 overflow-y-auto max-h-96">
                      <p className="text-gray-800 dark:text-white text-[15px] leading-relaxed whitespace-pre-wrap">
                        {translation}
                      </p>
                      {meta.sentiment && (
                        <div className="mt-4 flex items-center gap-2 text-sm">
                          <span className="font-semibold">Sentiment:</span>
                          {meta.sentiment === 'positive' ? (
                            <ThumbsUp size={16} className="text-green-500" />
                          ) : meta.sentiment === 'negative' ? (
                            <ThumbsDown size={16} className="text-red-500" />
                          ) : (
                            <Minus size={16} className="text-gray-500" />
                          )}
                          <span>{meta.sentiment}</span>
                        </div>
                      )}
                      {meta.confidence && (
                        <div className="mt-2 text-sm">
                          <span className="font-semibold">Confidence:</span>{' '}
                          {meta.confidence}%
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {translation && fileUrls.length > 0 && (
                <div className="mt-6 border-t pt-4">
                  <h4 className="font-bold mb-3 flex items-center gap-2">
                    <MessageCircle size={18} /> {t.chat}
                  </h4>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleChat();
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      value={chatMessage}
                      onChange={(e) => setChatMessage(e.target.value)}
                      placeholder="Ask about this document..."
                      className="flex-1 p-2 border rounded bg-white dark:bg-gray-900"
                    />
                    <button
                      type="submit"
                      disabled={isChatLoading}
                      className="bg-blue-500 text-white px-4 rounded-lg hover:bg-blue-600 cursor-pointer"
                    >
                      {isChatLoading ? (
                        <Loader2 size={18} className="animate-spin" />
                      ) : (
                        <Send size={18} />
                      )}
                    </button>
                  </form>
                  {chatResponse && (
                    <div className="mt-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg text-sm whitespace-pre-wrap">
                      {chatResponse}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* History */}
        {history.length > 0 && (
          <div className="w-full max-w-7xl mx-auto mt-8">
            <div className="flex justify-between items-center mb-2">
              <h4 className="font-bold flex items-center gap-2">
                <History size={18} /> {t.history}
              </h4>
              <button
                type="button"
                onClick={() => setHistory([])}
                className="text-red-500 text-sm hover:underline cursor-pointer"
              >
                {t.clearHistory}
              </button>
            </div>
            <ul className="space-y-2">
              {history.map((item, idx) => (
                <li
                  key={`${item.time}-${idx}`}
                  className="flex justify-between items-center text-sm bg-gray-50 dark:bg-gray-700 p-2 rounded"
                >
                  <span>
                    {Array.isArray(item.files) ? item.files.join(', ') : ''}{' '}
                    <span className="opacity-50">
                      ({item.language}, {item.time})
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </main>

      <Footer />

      {toast && (
        <div
          className={`fixed bottom-4 right-4 p-4 rounded-lg shadow-lg text-white z-50 ${
            toast.type === 'error' ? 'bg-red-500' : 'bg-green-500'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

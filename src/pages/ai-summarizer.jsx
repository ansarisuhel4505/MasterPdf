import React, { useState, useEffect, useRef } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { consumeChainFile } from '../lib/toolChain';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { upload } from '@vercel/blob/client';
import {
  UploadCloud, FileText, X, Sparkles, Settings, Copy, CheckCircle2,
  Download, Trash2, Plus, Sun, Moon, History, MessageCircle, Send,
  Type, List, FileCode, Presentation, File as FileIcon,
  Volume2, Square, AlertTriangle, Loader2, SlidersHorizontal, ChevronDown, ChevronUp,
  Target, Hash, StickyNote, BarChart3, ThumbsUp, ThumbsDown, Minus,
  BookOpen, Layers, HelpCircle, ChevronLeft, ChevronRight, RotateCw, Award
} from 'lucide-react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { Document, Packer, Paragraph, HeadingLevel } from 'docx';

const ACCEPTED_FORMATS = '.pdf,application/pdf';
const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024;
const STORAGE_KEY = 'masterpdf_ai_summary_history';

const SPEECH_LANG_MAP = {
  en: 'en-US',
  hi: 'hi-IN',
  es: 'es-ES',
  fr: 'fr-FR',
  de: 'de-DE',
};

const translations = {
  en: {
    fileUpload: 'Drag & drop PDF files here or',
    browse: 'Browse Files',
    options: 'Summarizer Options',
    basic: 'Basic',
    advanced: 'Advanced',
    length: 'Summary Length',
    short: 'Short (3-5 bullets)',
    medium: 'Medium (1 paragraph)',
    long: 'Long (2-3 paragraphs)',
    type: 'Summary Type',
    bullet: 'Bullet Points',
    paragraph: 'Paragraph',
    executive: 'Executive Summary',
    language: 'Language',
    pageRange: 'Page Range (e.g., 1-5)',
    includeMetrics: 'Include Key Metrics',
    sectionSummary: 'Section-wise Summary',
    highlight: 'Highlight Important Sentences',
    keywords: 'Extract Keywords',
    actionItems: 'Action Items Detection',
    tone: 'Tone',
    formal: 'Formal',
    casual: 'Casual',
    technical: 'Technical',
    simple: 'Simple',
    sentiment: 'Sentiment Analysis',
    confidence: 'Confidence Score',
    citation: 'Citation Mapping',
    chat: 'Ask Follow-up',
    generate: 'Generate Summary',
    processing: 'Analyzing...',
    copy: 'Copy Text',
    copied: 'Copied!',
    downloadTxt: 'Download .txt',
    downloadMd: 'Download .md',
    exportWord: 'Export to Word',
    exportPdf: 'Export to PDF',
    exportPpt: 'Export to PPT',
    audio: 'Listen (TTS)',
    stopAudio: 'Stop',
    summaryOutput: 'AI Summary Result',
    noSummary: "Click 'Generate Summary' to extract key insights.",
    error: 'Something went wrong. Please try again.',
    invalidFile: 'Please upload a valid PDF file.',
    fileTooLarge: 'Each PDF must be 50 MB or smaller.',
    history: 'History',
    clearHistory: 'Clear History',
  },
  hi: {
    fileUpload: 'PDF फ़ाइलें यहाँ खींचें या',
    browse: 'फ़ाइलें चुनें',
    options: 'समरीकरण विकल्प',
    basic: 'मूल',
    advanced: 'उन्नत',
    length: 'समरी लंबाई',
    short: 'छोटी (3-5 बुलेट्स)',
    medium: 'मध्यम (1 पैराग्राफ)',
    long: 'लंबी (2-3 पैराग्राफ)',
    type: 'समरी प्रकार',
    bullet: 'बुलेट पॉइंट्स',
    paragraph: 'पैराग्राफ',
    executive: 'कार्यकारी समरी',
    language: 'भाषा',
    pageRange: 'पेज रेंज (जैसे 1-5)',
    includeMetrics: 'मुख्य मेट्रिक्स शामिल करें',
    sectionSummary: 'सेक्शन-वार समरी',
    highlight: 'महत्वपूर्ण वाक्य हाइलाइट करें',
    keywords: 'कीवर्ड निकालें',
    actionItems: 'कार्य आइटम पहचानें',
    tone: 'स्वर',
    formal: 'औपचारिक',
    casual: 'अनौपचारिक',
    technical: 'तकनीकी',
    simple: 'सरल',
    sentiment: 'भावना विश्लेषण',
    confidence: 'विश्वास स्कोर',
    citation: 'उद्धरण मैपिंग',
    chat: 'प्रश्न पूछें',
    generate: 'समरी बनाएं',
    processing: 'विश्लेषण हो रहा है...',
    copy: 'टेक्स्ट कॉपी करें',
    copied: 'कॉपी हो गया!',
    downloadTxt: '.txt डाउनलोड करें',
    downloadMd: '.md डाउनलोड करें',
    exportWord: 'Word में निर्यात करें',
    exportPdf: 'PDF में निर्यात करें',
    exportPpt: 'PPT में निर्यात करें',
    audio: 'सुनें (TTS)',
    stopAudio: 'रोकें',
    summaryOutput: 'AI समरी परिणाम',
    noSummary: "समरी बनाने के लिए 'Generate Summary' पर क्लिक करें।",
    error: 'कुछ गड़बड़ हुई। कृपया पुनः प्रयास करें।',
    invalidFile: 'कृपया एक मान्य PDF फ़ाइल अपलोड करें।',
    fileTooLarge: 'प्रत्येक PDF 50 MB या उससे छोटी होनी चाहिए।',
    history: 'इतिहास',
    clearHistory: 'इतिहास साफ़ करें',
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

export default function AiSummarizer() {
  const router = useRouter();
useEffect(() => {
  if (!router.isReady || router.query.chain !== '1') return;
  consumeChainFile().then((handoff) => {
    if (handoff?.file) addFiles([handoff.file]);
  });
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [router.isReady, router.query.chain]);
```[cite: 83]
  const [files, setFiles] = useState([]);
  const [fileUrls, setFileUrls] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [summary, setSummary] = useState('');
  const [copied, setCopied] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [lang, setLang] = useState('en');
  const [history, setHistory] = useState([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [toast, setToast] = useState(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [chatMessage, setChatMessage] = useState('');
  const [chatResponse, setChatResponse] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [summaryMeta, setSummaryMeta] = useState({});
  // Interactive AI Study Pack states
  const [studyTab, setStudyTab] = useState('summary'); // 'summary' | 'notes' | 'flashcards' | 'quiz'
  const [studyNotes, setStudyNotes] = useState('');
  const [flashcards, setFlashcards] = useState([]);
  const [cardIndex, setCardIndex] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [quizItems, setQuizItems] = useState([]);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [isStudyLoading, setIsStudyLoading] = useState(false);
  const [options, setOptions] = useState({
    length: 'medium',
    type: 'bullet',
    language: 'en',
    pageRange: '',
    includeMetrics: false,
    sectionSummary: false,
    highlight: false,
    keywords: false,
    actionItems: false,
    tone: 'formal',
    sentiment: false,
    confidence: false,
    citation: false,
    noiseReduction: false,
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
      // Ignore storage quota errors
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
      setSummary('');
      setChatResponse('');
      setSummaryMeta({});
    setStudyTab('summary');
    setStudyNotes('');
    setFlashcards([]);
    setQuizItems([]);
    setQuizAnswers({});
      setStudyTab('summary');
      setStudyNotes('');
      setFlashcards([]);
      setQuizItems([]);
      setQuizAnswers({});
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
    setSummary('');
    setChatResponse('');
  };

  const clearAll = () => {
    setFiles([]);
    setFileUrls([]);
    setSummary('');
    setChatResponse('');
    setSummaryMeta({});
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

  const generateSummary = async () => {
    if (files.length === 0) {
      showToast(t.invalidFile, 'error');
      return;
    }

    setIsProcessing(true);
    setSummary('');
    setChatResponse('');
    startProgress();

    try {
      const uploadedUrls = [];
      for (const file of files) {
        const blob = await upload(file.name, file, {
          access: 'public',
          handleUploadUrl: '/api/upload',
        });
        uploadedUrls.push(blob.url);
      }
      setFileUrls(uploadedUrls);

      const response = await fetch('/api/master-convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'ai-summarizer',
          fileUrls: uploadedUrls,
          options,
        }),
      });

      const data = await response.json();

      if (response.ok && data.textResult) {
        setSummary(data.textResult);
        setSummaryMeta(data.meta || {});
        const newEntry = {
          time: new Date().toLocaleString(),
          files: files.map((f) => f.name),
          url: data.downloadUrl || '',
        };
        setHistory((prev) => [newEntry, ...prev].slice(0, 10));
        showToast('Summary generated!');
      } else {
        throw new Error(data.error || 'Summarization failed');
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
          options: { language: options.language },
        }),
      });
      const data = await response.json();
      if (response.ok && data.textResult) {
        setChatResponse(data.textResult);
        setChatMessage('');
      } else {
        setChatResponse(data.error || 'AI could not answer. Try another question.');
      }
    } catch {
      setChatResponse('Error connecting to AI.');
    } finally {
      setIsChatLoading(false);
    }
  };

  const generateStudyPack = async (mode) => {
    setStudyTab(mode);
    if (mode === 'summary') return;
    if (mode === 'notes' && studyNotes) return;
    if (mode === 'flashcards' && flashcards.length > 0) return;
    if (mode === 'quiz' && quizItems.length > 0) return;
    if (files.length === 0 || isStudyLoading) return;

    setIsStudyLoading(true);
    try {
      let urls = fileUrls;
      if (urls.length === 0) {
        const uploaded = [];
        for (const f of files) {
          const blob = await upload(f.name, f, {
            access: 'public',
            handleUploadUrl: '/api/upload',
          });
          uploaded.push(blob.url);
        }
        urls = uploaded;
        setFileUrls(urls);
      }

      const response = await fetch('/api/master-convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'ai-study-pack',
          fileUrls: urls,
          options: {
            studyMode: mode,
            language: options.language,
            pageRange: options.pageRange,
          },
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || 'Study pack generation failed.');

      if (mode === 'notes' && data.textResult) {
        setStudyNotes(data.textResult);
        showToast('Exam notes ready!');
      } else if (mode === 'flashcards' && Array.isArray(data.flashcards)) {
        setFlashcards(data.flashcards);
        setCardIndex(0);
        setCardFlipped(false);
        showToast(`Generated ${data.flashcards.length} flashcards!`);
      } else if (mode === 'quiz' && Array.isArray(data.quiz)) {
        setQuizItems(data.quiz);
        setQuizAnswers({});
        showToast(`Generated ${data.quiz.length} MCQ questions!`);
      }
    } catch (err) {
      showToast(err?.message || 'Could not generate study pack.', 'error');
    } finally {
      setIsStudyLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!summary) return;
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Copy failed. Please select and copy manually.', 'error');
    }
  };

  const downloadText = (format) => {
    if (!summary) return;
    const isMd = format === 'md';
    const blob = new Blob([summary], {
      type: isMd ? 'text/markdown;charset=utf-8' : 'text/plain;charset=utf-8',
    });
    downloadBlob(blob, `summary.${isMd ? 'md' : 'txt'}`);
  };

  const exportToWord = async () => {
    if (!summary) return;
    try {
      const paragraphs = summary
        .split('\n')
        .map((line) => new Paragraph({ text: line }));
      const doc = new Document({
        sections: [
          {
            children: [
              new Paragraph({ text: 'AI Summary', heading: HeadingLevel.HEADING_1 }),
              ...paragraphs,
            ],
          },
        ],
      });
      const blob = await Packer.toBlob(doc);
      downloadBlob(blob, 'summary.docx');
    } catch {
      showToast('Failed to export Word document.', 'error');
    }
  };

  const exportToPdf = async () => {
    if (!summary) return;
    try {
      const pdfDoc = await PDFDocument.create();
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const fontSize = 11;
      const lineHeight = 17;
      const margin = 50;
      const pageWidth = 595.28;
      const pageHeight = 841.89;

      const safeSummary = summary.replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '?');
      const lines = wrapTextForPdf(
        safeSummary,
        pageWidth - margin * 2,
        font,
        fontSize
      );

      let page = pdfDoc.addPage([pageWidth, pageHeight]);
      let y = pageHeight - margin;

      page.drawText('AI Summary', {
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
        'summary.pdf'
      );
    } catch {
      showToast('Failed to export PDF.', 'error');
    }
  };

  const exportToPpt = async () => {
    if (!summary) return;
    try {
      const mod = await import('pptxgenjs');
      const PptxGenJS = mod.default || mod;
      const pptx = new PptxGenJS();
      pptx.defineLayout({ name: 'A4', width: 10, height: 7.5 });
      pptx.layout = 'A4';

      const chunks = summary.match(/.{1,1400}/gs) || [summary];
      chunks.forEach((chunk, index) => {
        const slide = pptx.addSlide();
        slide.addText(index === 0 ? 'AI Summary' : `AI Summary (${index + 1})`, {
          x: 0.7,
          y: 0.4,
          w: 8.6,
          h: 0.7,
          fontSize: 22,
          bold: true,
        });
        slide.addText(chunk, {
          x: 0.7,
          y: 1.25,
          w: 8.6,
          h: 5.6,
          fontSize: 12,
          valign: 'top',
        });
      });

      await pptx.writeFile({ fileName: 'summary.pptx' });
    } catch {
      showToast('Failed to export PowerPoint.', 'error');
    }
  };

  const speak = () => {
    if (!summary || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    if (isAudioPlaying) {
      window.speechSynthesis.cancel();
      setIsAudioPlaying(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(summary);
    utterance.lang = SPEECH_LANG_MAP[options.language] || options.language || 'en-US';
    utterance.onend = () => setIsAudioPlaying(false);
    utterance.onerror = () => setIsAudioPlaying(false);
    window.speechSynthesis.speak(utterance);
    setIsAudioPlaying(true);
  };

  const renderSummary = () => {
    if (!summary) return <div className="text-gray-400">{t.noSummary}</div>;
    const lines = summary.split('\n').filter((line) => line.trim() !== '');
    if (options.type === 'bullet') {
      return (
        <ul className="list-disc pl-5 space-y-2">
          {lines.map((line, idx) => (
            <li key={idx}>{line.replace(/^[-*•]\s*/, '')}</li>
          ))}
        </ul>
      );
    }
    return <div className="whitespace-pre-wrap">{summary}</div>;
  };

  return (
    <div
      className={`min-h-screen flex flex-col font-sans ${darkMode ? 'dark bg-gray-900 text-white' : 'bg-[#F5F5F7] text-gray-900'}`}
    >
      <Head>
        <title>AI PDF Summarizer Online Free | MasterPdf</title>
        <meta
          name="description"
          content="Summarize PDF documents, articles, and essays instantly using AI. Get key insights and bullet points for free."
        />
      </Head>

      <Navbar />

      <main className="flex-grow flex flex-col p-4 sm:p-6 mt-16 mb-10">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full text-xs font-bold mb-4">
            <Sparkles size={14} /> AI Powered
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold mb-2">AI PDF Summarizer</h1>
          <p className="text-base sm:text-lg opacity-80">
            Summarize PDFs with advanced AI options
          </p>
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
              <SlidersHorizontal size={18} /> {t.options}
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">{t.length}</label>
                <select
                  value={options.length}
                  onChange={(e) => setOptions({ ...options, length: e.target.value })}
                  className="w-full p-2 border rounded bg-white dark:bg-gray-900"
                >
                  <option value="short">{t.short}</option>
                  <option value="medium">{t.medium}</option>
                  <option value="long">{t.long}</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">{t.type}</label>
                <select
                  value={options.type}
                  onChange={(e) => setOptions({ ...options, type: e.target.value })}
                  className="w-full p-2 border rounded bg-white dark:bg-gray-900"
                >
                  <option value="bullet">{t.bullet}</option>
                  <option value="paragraph">{t.paragraph}</option>
                  <option value="executive">{t.executive}</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">{t.language}</label>
                <select
                  value={options.language}
                  onChange={(e) => setOptions({ ...options, language: e.target.value })}
                  className="w-full p-2 border rounded bg-white dark:bg-gray-900"
                >
                  <option value="en">English</option>
                  <option value="hi">Hindi</option>
                  <option value="es">Spanish</option>
                  <option value="fr">French</option>
                  <option value="de">German</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">{t.pageRange}</label>
                <input
                  type="text"
                  value={options.pageRange}
                  onChange={(e) => setOptions({ ...options, pageRange: e.target.value })}
                  placeholder="e.g., 1-5"
                  className="w-full p-2 border rounded bg-white dark:bg-gray-900"
                />
              </div>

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
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={options.includeMetrics}
                      onChange={(e) =>
                        setOptions({ ...options, includeMetrics: e.target.checked })
                      }
                    />
                    <Target size={16} /> {t.includeMetrics}
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={options.sectionSummary}
                      onChange={(e) =>
                        setOptions({ ...options, sectionSummary: e.target.checked })
                      }
                    />
                    <StickyNote size={16} /> {t.sectionSummary}
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={options.highlight}
                      onChange={(e) =>
                        setOptions({ ...options, highlight: e.target.checked })
                      }
                    />
                    <Type size={16} /> {t.highlight}
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={options.keywords}
                      onChange={(e) =>
                        setOptions({ ...options, keywords: e.target.checked })
                      }
                    />
                    <Hash size={16} /> {t.keywords}
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={options.actionItems}
                      onChange={(e) =>
                        setOptions({ ...options, actionItems: e.target.checked })
                      }
                    />
                    <List size={16} /> {t.actionItems}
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
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={options.sentiment}
                      onChange={(e) =>
                        setOptions({ ...options, sentiment: e.target.checked })
                      }
                    />
                    <BarChart3 size={16} /> {t.sentiment}
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={options.confidence}
                      onChange={(e) =>
                        setOptions({ ...options, confidence: e.target.checked })
                      }
                    />
                    <FileCode size={16} /> {t.confidence}
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={options.citation}
                      onChange={(e) =>
                        setOptions({ ...options, citation: e.target.checked })
                      }
                    />
                    <FileIcon size={16} /> {t.citation}
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={options.noiseReduction}
                      onChange={(e) =>
                        setOptions({ ...options, noiseReduction: e.target.checked })
                      }
                    />
                    <AlertTriangle size={16} /> Noise Reduction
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
                    <span className="text-lg font-semibold block">{t.fileUpload}</span>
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
                          <span className="text-xs opacity-50 shrink-0">
                            ({(file.size / 1024 / 1024).toFixed(2)} MB)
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
                <div className="mt-4">
                  <button
                    type="button"
                    onClick={generateSummary}
                    disabled={isProcessing}
                    className="w-full flex items-center justify-center gap-2 px-8 py-4 rounded-xl text-white font-bold text-lg bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 cursor-pointer"
                  >
                    {isProcessing ? (
                      <>
                        <Settings className="animate-spin" size={24} /> {t.processing}{' '}
                        {progress}%
                      </>
                    ) : (
                      <>
                        {t.generate} <Sparkles size={24} />
                      </>
                    )}
                  </button>
                  {isProcessing && (
                    <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                      <div
                        className="bg-indigo-500 h-2 rounded-full transition-all"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Interactive AI Study Pack Switcher */}
              {files.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2 border-t pt-4">
                  {[
                    { id: 'summary', label: 'Summary', icon: Sparkles },
                    { id: 'notes', label: 'Exam Notes', icon: BookOpen },
                    { id: 'flashcards', label: 'Flashcards', icon: Layers },
                    { id: 'quiz', label: 'MCQ Quiz', icon: HelpCircle },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        disabled={isProcessing || isStudyLoading}
                        onClick={() => generateStudyPack(tab.id)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                          studyTab === tab.id
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                            : 'bg-gray-50 dark:bg-gray-700 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-600 hover:border-indigo-400'
                        }`}
                      >
                        <Icon size={14} /> {tab.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {isStudyLoading && (
                <div className="mt-6 p-10 bg-gray-50 dark:bg-gray-900 border rounded-xl flex flex-col items-center justify-center gap-2 text-sm text-indigo-600 font-bold">
                  <Loader2 size={28} className="animate-spin" />
                  <span>Generating {studyTab === 'notes' ? 'Exam Notes' : studyTab === 'flashcards' ? 'Flashcards' : 'MCQ Quiz'}...</span>
                </div>
              )}

              {!isStudyLoading && studyTab === 'notes' && studyNotes && (
                <div className="mt-6">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="text-xl font-bold flex items-center gap-2">
                      <BookOpen size={20} className="text-indigo-600" /> Exam Revision Notes
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        downloadBlob(
                          new Blob([studyNotes], { type: 'text/markdown;charset=utf-8' }),
                          'exam-notes.md'
                        )
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-bold bg-indigo-600 text-white px-3 py-1.5 rounded-lg cursor-pointer"
                    >
                      <Download size={14} /> Save .md
                    </button>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-900 border rounded-xl p-6 overflow-y-auto max-h-[420px] whitespace-pre-wrap text-sm leading-relaxed">
                    {studyNotes}
                  </div>
                </div>
              )}

              {!isStudyLoading && studyTab === 'flashcards' && flashcards.length > 0 && (
                <div className="mt-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-bold flex items-center gap-2">
                      <Layers size={20} className="text-indigo-600" /> Flashcards ({cardIndex + 1}/{flashcards.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => setCardFlipped((prev) => !prev)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
                    >
                      <RotateCw size={14} /> Flip Card
                    </button>
                  </div>

                  <div
                    onClick={() => setCardFlipped((prev) => !prev)}
                    className={`min-h-[200px] p-8 rounded-2xl border-2 cursor-pointer flex flex-col items-center justify-center text-center transition shadow-sm select-none ${
                      cardFlipped
                        ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-500'
                        : 'bg-gray-50 dark:bg-gray-900 border-gray-200 dark:border-gray-700 hover:border-indigo-400'
                    }`}
                  >
                    <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-600 mb-3">
                      {cardFlipped ? 'Answer' : 'Question (Click to reveal)'}
                    </span>
                    <p className="text-base sm:text-lg font-semibold leading-relaxed">
                      {cardFlipped ? flashcards[cardIndex]?.back : flashcards[cardIndex]?.front}
                    </p>
                  </div>

                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      disabled={cardIndex === 0}
                      onClick={() => {
                        setCardIndex((i) => Math.max(0, i - 1));
                        setCardFlipped(false);
                      }}
                      className="inline-flex items-center gap-1 px-4 py-2 rounded-lg border text-xs font-bold disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft size={16} /> Previous
                    </button>
                    <button
                      type="button"
                      disabled={cardIndex >= flashcards.length - 1}
                      onClick={() => {
                        setCardIndex((i) => Math.min(flashcards.length - 1, i + 1));
                        setCardFlipped(false);
                      }}
                      className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
                    >
                      Next <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              )}

              {!isStudyLoading && studyTab === 'quiz' && quizItems.length > 0 && (
                <div className="mt-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xl font-bold flex items-center gap-2">
                      <HelpCircle size={20} className="text-indigo-600" /> Practice MCQ Quiz
                    </h3>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-green-100 text-green-800 px-3 py-1 rounded-full">
                      <Award size={14} /> Score:{' '}
                      {quizItems.reduce(
                        (acc, q, idx) => acc + (quizAnswers[idx] === q.answerIndex ? 1 : 0),
                        0
                      )}{' '}
                      / {quizItems.length}
                    </span>
                  </div>

                  <div className="space-y-4 max-h-[460px] overflow-y-auto pr-1">
                    {quizItems.map((q, qIdx) => {
                      const picked = quizAnswers[qIdx];
                      const answered = picked !== undefined;
                      return (
                        <div
                          key={qIdx}
                          className="p-4 rounded-xl border bg-gray-50 dark:bg-gray-900 border-gray-200 dark:border-gray-700 space-y-2.5"
                        >
                          <p className="font-bold text-sm">
                            Q{qIdx + 1}. {q.question}
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {q.options.map((opt, oIdx) => {
                              const isCorrect = oIdx === q.answerIndex;
                              const isPicked = picked === oIdx;
                              let cls =
                                'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-indigo-400';
                              if (answered) {
                                if (isCorrect) cls = 'bg-green-100 text-green-900 border-green-500 font-bold';
                                else if (isPicked) cls = 'bg-red-100 text-red-900 border-red-500';
                              }
                              return (
                                <button
                                  key={oIdx}
                                  type="button"
                                  disabled={answered}
                                  onClick={() =>
                                    setQuizAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                                  }
                                  className={`p-2.5 rounded-lg border text-left text-xs transition cursor-pointer ${cls}`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                          {answered && q.explanation && (
                            <p className="text-xs text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 p-2.5 rounded-lg">
                              <strong>Explanation:</strong> {q.explanation}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {studyTab === 'summary' && summary && (
                <div className="mt-6">
                  <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
                    <h3 className="text-xl font-bold">{t.summaryOutput}</h3>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={handleCopy}
                        className="flex items-center gap-1 text-sm font-semibold text-gray-600 dark:text-gray-300 hover:text-indigo-600 cursor-pointer"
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
                        className="text-gray-600 dark:text-gray-300 hover:text-indigo-600 cursor-pointer"
                      >
                        <Download size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadText('md')}
                        title={t.downloadMd}
                        className="text-gray-600 dark:text-gray-300 hover:text-indigo-600 cursor-pointer"
                      >
                        <FileIcon size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={exportToWord}
                        title={t.exportWord}
                        className="text-gray-600 dark:text-gray-300 hover:text-indigo-600 cursor-pointer"
                      >
                        <FileText size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={exportToPdf}
                        title={t.exportPdf}
                        className="text-xs font-bold px-2 py-1 rounded border border-gray-300 dark:border-gray-600 hover:text-indigo-600 cursor-pointer"
                      >
                        PDF
                      </button>
                      <button
                        type="button"
                        onClick={exportToPpt}
                        title={t.exportPpt}
                        className="text-gray-600 dark:text-gray-300 hover:text-indigo-600 cursor-pointer"
                      >
                        <Presentation size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={speak}
                        title={isAudioPlaying ? t.stopAudio : t.audio}
                        className="text-gray-600 dark:text-gray-300 hover:text-indigo-600 cursor-pointer"
                      >
                        {isAudioPlaying ? <Square size={16} /> : <Volume2 size={16} />}
                      </button>
                    </div>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-900 border rounded-xl p-6 overflow-y-auto max-h-96">
                    {renderSummary()}
                    {summaryMeta.sentiment && (
                      <div className="mt-4 flex items-center gap-2 text-sm">
                        <span className="font-semibold">Sentiment:</span>
                        {summaryMeta.sentiment === 'positive' ? (
                          <ThumbsUp size={16} className="text-green-500" />
                        ) : summaryMeta.sentiment === 'negative' ? (
                          <ThumbsDown size={16} className="text-red-500" />
                        ) : (
                          <Minus size={16} className="text-gray-500" />
                        )}
                        <span>{summaryMeta.sentiment}</span>
                      </div>
                    )}
                    {summaryMeta.confidence && (
                      <div className="mt-2 text-sm">
                        <span className="font-semibold">Confidence:</span>{' '}
                        {summaryMeta.confidence}%
                      </div>
                    )}
                  </div>
                </div>
              )}

              {summary && fileUrls.length > 0 && (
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
                    <span className="opacity-50">({item.time})</span>
                  </span>
                  {item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-500"
                    >
                      Download
                    </a>
                  )}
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

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Globe,
  ChevronDown,
  Mail,
  X,
  FileText,
  Home,
  Info,
  Briefcase,
  Wrench,
  ShieldCheck,
  Scale,
} from 'lucide-react';

const LANGUAGES = [
  { name: 'English', code: 'en' },
  { name: 'Español', code: 'es' },
  { name: 'Français', code: 'fr' },
  { name: 'Deutsch', code: 'de' },
  { name: 'Italiano', code: 'it' },
  { name: 'Português', code: 'pt' },
  { name: '日本語 (Japanese)', code: 'ja' },
  { name: 'Русский (Russian)', code: 'ru' },
  { name: '한국어 (Korean)', code: 'ko' },
  { name: '中文 (Chinese)', code: 'zh-CN' },
  { name: 'हिन्दी (Hindi)', code: 'hi' },
  { name: 'Bahasa Indonesia', code: 'id' },
  { name: 'Türkçe', code: 'tr' },
  { name: 'Tiếng Việt', code: 'vi' },
  { name: 'العربية (Arabic)', code: 'ar' },
  { name: 'मराठी (Marathi)', code: 'mr' },
];

const ALL_32_TOOLS = [
  { title: 'Merge PDF', path: '/merge-pdf' },
  { title: 'Split PDF', path: '/split-pdf' },
  { title: 'Compress PDF', path: '/compress-pdf' },
  { title: 'PDF to Word', path: '/pdf-to-word' },
  { title: 'PDF to PowerPoint', path: '/pdf-to-powerpoint' },
  { title: 'PDF to Excel', path: '/pdf-to-excel' },
  { title: 'Word to PDF', path: '/word-to-pdf' },
  { title: 'PowerPoint to PDF', path: '/powerpoint-to-pdf' },
  { title: 'Excel to PDF', path: '/excel-to-pdf' },
  { title: 'Edit PDF', path: '/edit-pdf' },
  { title: 'PDF to JPG', path: '/pdf-to-jpg' },
  { title: 'JPG to PDF', path: '/jpg-to-pdf' },
  { title: 'Sign PDF', path: '/sign-pdf' },
  { title: 'Watermark', path: '/watermark' },
  { title: 'Rotate PDF', path: '/rotate-pdf' },
  { title: 'HTML to PDF', path: '/html-to-pdf' },
  { title: 'Unlock PDF', path: '/unlock-pdf' },
  { title: 'Protect PDF', path: '/protect-pdf' },
  { title: 'Organize PDF', path: '/organize-pdf' },
  { title: 'PDF to PDF/A', path: '/pdf-to-pdfa' },
  { title: 'Repair PDF', path: '/repair-pdf' },
  { title: 'Page Numbers', path: '/page-numbers' },
  { title: 'Scan to PDF', path: '/scan-to-pdf' },
  { title: 'OCR PDF', path: '/ocr-pdf' },
  { title: 'Compare PDF', path: '/compare-pdf' },
  { title: 'Redact PDF', path: '/redact-pdf' },
  { title: 'Crop PDF', path: '/crop-pdf' },
  { title: 'PDF Forms', path: '/pdf-forms' },
  { title: 'AI Summarizer', path: '/ai-summarizer' },
  { title: 'Translate PDF', path: '/translate-pdf' },
  { title: 'PDF to Markdown', path: '/pdf-to-markdown' },
  { title: 'Background Remover', path: '/background-remover' },
];

export default function Footer() {
  const [selectedLang, setSelectedLang] = useState('English');
  const [isLangOpen, setIsLangOpen] = useState(false);
  const [isToolsModalOpen, setIsToolsModalOpen] = useState(false);

  useEffect(() => {
    if (!document.querySelector('script[src*="translate_a/element.js"]')) {
      const addScript = document.createElement('script');
      addScript.src =
        'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
      addScript.async = true;
      document.body.appendChild(addScript);

      window.googleTranslateElementInit = () => {
        if (window.google?.translate?.TranslateElement) {
          new window.google.translate.TranslateElement(
            { pageLanguage: 'en', autoDisplay: false },
            'google_translate_element'
          );
        }
      };
    }

    if (!document.getElementById('google-translate-styles')) {
      const style = document.createElement('style');
      style.id = 'google-translate-styles';
      style.innerHTML = `
        .goog-te-banner-frame.skiptranslate, .skiptranslate > iframe { display: none !important; }
        body { top: 0px !important; position: static !important; }
        #google_translate_element { display: none !important; }
        .goog-tooltip, .goog-tooltip:hover { display: none !important; }
        .goog-text-highlight { background-color: transparent !important; border: none !important; box-shadow: none !important; }
      `;
      document.head.appendChild(style);
    }

    const match = document.cookie.match(/(^|;) ?googtrans=([^;]*)(;|$)/);
    if (match) {
      const currentCode = match[2].split('/')[2];
      const langObj = LANGUAGES.find((l) => l.code === currentCode);
      if (langObj) setSelectedLang(langObj.name);
    }
  }, []);

  const handleLanguageChange = (langName, langCode) => {
    setSelectedLang(langName);
    setIsLangOpen(false);

    const hostname = window.location.hostname;
    const rootDomain = hostname.split('.').slice(-2).join('.');
    const domainsToWipe = [hostname, `.${hostname}`, rootDomain, `.${rootDomain}`];

    domainsToWipe.forEach((domain) => {
      document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=${domain};`;
    });
    document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';

    try {
      window.localStorage.removeItem('googtrans');
      window.sessionStorage.removeItem('googtrans');
    } catch {
      // Ignore storage access errors
    }

    if (langCode !== 'en') {
      document.cookie = `googtrans=/en/${langCode}; path=/;`;
      document.cookie = `googtrans=/en/${langCode}; path=/; domain=.${rootDomain};`;
    }

    window.location.reload();
  };

  return (
    <>
      <div id="google_translate_element" />

      <footer className="bg-[#1A1A1A] text-[#999999] pt-16 pb-8 text-sm font-sans mt-auto border-t border-[#333]">
        <div className="max-w-[1400px] mx-auto px-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-10 mb-12">
            <div className="flex flex-col gap-4">
              <h2 className="text-2xl font-black text-white tracking-tight">
                M<span className="text-[#E5322D]">ASTER</span>PDF
              </h2>
              <p className="text-gray-400 text-xs leading-relaxed">
                Free online PDF, OCR, image, and AI document suite combining fast local browser
                tools with temporary cloud conversions.
              </p>
              <div className="text-xs text-gray-500 mt-2">
                © {new Date().getFullYear()} MasterPdf. <br />
                All rights reserved.
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <h4 className="text-white font-bold tracking-wider mb-2 text-xs uppercase">
                Quick Links
              </h4>
              <Link href="/" className="flex items-center gap-2 hover:text-white transition">
                <Home size={16} className="text-[#E5322D]" />
                <span>Home</span>
              </Link>
              <Link href="/about" className="flex items-center gap-2 hover:text-white transition">
                <Info size={16} className="text-[#E5322D]" />
                <span>About us</span>
              </Link>
              <Link
                href="/services"
                className="flex items-center gap-2 hover:text-white transition"
              >
                <Briefcase size={16} className="text-[#E5322D]" />
                <span>Services</span>
              </Link>
              <button
                type="button"
                onClick={() => setIsToolsModalOpen(true)}
                className="flex items-center gap-2 text-left hover:text-white transition cursor-pointer"
              >
                <Wrench size={16} className="text-[#E5322D]" />
                <span>All 32 PDF Tools</span>
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <h4 className="text-white font-bold tracking-wider mb-2 text-xs uppercase">
                Legal & Support
              </h4>
              <Link href="/privacy" className="flex items-center gap-2 hover:text-white transition">
                <ShieldCheck size={16} className="text-green-500" />
                <span>Privacy Policy</span>
              </Link>
              <Link href="/terms" className="flex items-center gap-2 hover:text-white transition">
                <Scale size={16} className="text-[#E5322D]" />
                <span>Terms of Service</span>
              </Link>
              <a
                href="mailto:ansarisuhel4505@gmail.com"
                className="flex items-center gap-2 text-gray-300 hover:text-white transition"
              >
                <Mail size={16} className="text-blue-400 shrink-0" />
                <span className="text-xs break-all">ansarisuhel4505@gmail.com</span>
              </a>
            </div>

            <div className="flex flex-col gap-3">
              <h4 className="text-white font-bold tracking-wider mb-2 text-xs uppercase">
                Developer
              </h4>
              <div className="bg-[#222222] p-3 rounded-lg border border-[#333333]">
                <p className="text-white font-semibold text-sm mb-1">Suhel Ansari</p>
                <p className="text-gray-400 text-[11px] leading-tight">
                  B.Tech Computer Science & Engineering
                </p>
                <a
                  href="https://suhelansari.tech"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block text-[11px] text-[#E5322D] hover:underline mt-2 font-semibold"
                >
                  suhelansari.tech →
                </a>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <h4 className="text-white font-bold tracking-wider mb-2 text-xs uppercase">
                Connect
              </h4>
              <div className="flex flex-col gap-3">
                <a
                  href="https://github.com/ansarisuhel4505"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 text-gray-400 hover:text-white transition-colors"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                  </svg>
                  <span className="text-xs">GitHub</span>
                </a>
                <a
                  href="https://www.linkedin.com/in/suhelansari-recgonda/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 text-gray-400 hover:text-[#0A66C2] transition-colors"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                  </svg>
                  <span className="text-xs">LinkedIn</span>
                </a>
                <a
                  href="https://www.instagram.com/ansarisuhel4505/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 text-gray-400 hover:text-[#E1306C] transition-colors"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
                  </svg>
                  <span className="text-xs">Instagram</span>
                </a>
              </div>
            </div>
          </div>

          <div className="border-t border-[#333333] my-6" />

          <div className="flex flex-col md:flex-row justify-between items-center gap-4 relative">
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsLangOpen((prev) => !prev)}
                className="flex items-center gap-2 bg-[#222222] border border-[#333333] px-4 py-2 rounded-md text-white text-xs font-semibold hover:bg-[#2a2a2a] transition notranslate cursor-pointer"
              >
                <Globe size={16} className="text-gray-400" />
                <span>Translate: {selectedLang}</span>
                <ChevronDown
                  size={14}
                  className={`transform transition-transform ${isLangOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {isLangOpen && (
                <div className="absolute bottom-full left-0 mb-2 w-56 bg-[#222222] border border-[#333333] rounded-lg shadow-2xl py-2 max-h-60 overflow-y-auto z-50 notranslate">
                  {LANGUAGES.map((lang) => (
                    <button
                      type="button"
                      key={lang.code}
                      onClick={() => handleLanguageChange(lang.name, lang.code)}
                      className="w-full text-left px-4 py-2 text-xs transition hover:bg-[#333] text-gray-300 cursor-pointer"
                    >
                      {lang.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="text-xs text-gray-500 text-center">
              Hybrid browser-side and encrypted temporary cloud document processing.
            </div>
          </div>
        </div>
      </footer>

      {isToolsModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setIsToolsModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center bg-gray-50 border-b p-4 px-6">
              <h3 className="text-xl font-black text-gray-800">All 32 MasterPdf Tools</h3>
              <button
                type="button"
                onClick={() => setIsToolsModalOpen(false)}
                aria-label="Close tools list"
                className="text-gray-500 hover:bg-gray-200 p-2 rounded-full transition cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 max-h-[70vh] overflow-y-auto">
              {ALL_32_TOOLS.map((tool) => (
                <Link
                  href={tool.path}
                  key={tool.path}
                  onClick={() => setIsToolsModalOpen(false)}
                  className="flex items-center gap-2.5 p-3 border border-gray-200 rounded-xl hover:border-[#E5322D] hover:shadow-sm transition bg-gray-50 hover:bg-red-50 group"
                >
                  <FileText
                    size={15}
                    className="text-[#E5322D] shrink-0 group-hover:scale-110 transition-transform"
                  />
                  <span className="font-bold text-gray-800 text-xs">{tool.title}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

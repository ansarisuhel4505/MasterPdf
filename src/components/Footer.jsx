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
  Sparkles,
  ArrowUpRight,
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

const ALL_TOOLS = [
  { title: 'Merge PDF', path: '/merge-pdf' },
  { title: 'Split PDF', path: '/split-pdf' },
  { title: 'Compress PDF', path: '/compress-pdf' },
  { title: 'PDF to Word', path: '/pdf-to-word' },
  { title: 'PDF to PowerPoint', path: '/pdf-to-powerpoint' },
  { title: 'PDF to Excel', path: '/pdf-to-excel' },
  { title: 'Word to PDF', path: '/word-to-pdf' },
  { title: 'PowerPoint to PDF', path: '/powerpoint-to-pdf' },
  { title: 'Exam & Form Kit', path: '/exam-form-kit' },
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

      <footer className="relative overflow-hidden bg-gradient-to-b from-[#0A0F28] via-[#070B1E] to-[#040612] text-indigo-200/75 pt-16 pb-10 text-sm font-sans mt-auto border-t border-indigo-400/20">
        {/* Neon Top Edge Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-rose-500 via-indigo-400 to-cyan-400 opacity-75"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/4 w-80 h-80 rounded-full bg-indigo-600/15 blur-[110px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-1/4 w-80 h-80 rounded-full bg-rose-600/15 blur-[110px]"
        />

        <div className="relative max-w-[1400px] mx-auto px-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-10 mb-12">
            {/* Brand Column */}
            <div className="flex flex-col gap-4">
              <Link href="/" className="inline-flex items-center gap-2.5 group w-fit">
                <div className="w-9 h-9 bg-gradient-to-br from-rose-500 via-red-500 to-fuchsia-600 rounded-xl border border-white/30 flex items-center justify-center text-white font-black text-xl shadow-[0_4px_0_#881337,0_8px_18px_rgba(244,63,94,0.45)] group-hover:-translate-y-0.5 transition">
                  M
                </div>
                <span className="text-2xl font-black text-white tracking-tight">
                  MASTER
                  <span className="bg-gradient-to-r from-rose-400 via-orange-400 to-amber-300 bg-clip-text text-transparent">
                    PDF
                  </span>
                </span>
              </Link>
              <p className="text-indigo-200/70 text-xs leading-relaxed">
                Free online PDF, OCR, image, and AI document suite combining fast local browser
                tools with temporary cloud conversions.
              </p>
              <div className="text-xs text-indigo-300/50 mt-1">
                © {new Date().getFullYear()} MasterPdf. <br />
                All rights reserved.
              </div>
            </div>

            {/* Quick Links */}
            <div className="flex flex-col gap-3">
              <h4 className="text-cyan-300 font-extrabold tracking-widest mb-2 text-[11px] uppercase">
                Quick Links
              </h4>
              <Link
                href="/"
                className="flex items-center gap-2.5 text-indigo-100/80 hover:text-white hover:translate-x-1 transition-all"
              >
                <Home size={16} className="text-rose-400" />
                <span>Home</span>
              </Link>
              <Link
                href="/about"
                className="flex items-center gap-2.5 text-indigo-100/80 hover:text-white hover:translate-x-1 transition-all"
              >
                <Info size={16} className="text-cyan-400" />
                <span>About us</span>
              </Link>
              <Link
                href="/services"
                className="flex items-center gap-2.5 text-indigo-100/80 hover:text-white hover:translate-x-1 transition-all"
              >
                <Briefcase size={16} className="text-amber-400" />
                <span>Services</span>
              </Link>
              <button
                type="button"
                onClick={() => setIsToolsModalOpen(true)}
                className="flex items-center gap-2.5 text-left text-indigo-100/80 hover:text-cyan-300 hover:translate-x-1 transition-all cursor-pointer"
              >
                <Wrench size={16} className="text-fuchsia-400" />
                <span>All {ALL_TOOLS.length} PDF Tools</span>
              </button>
            </div>

            {/* Legal & Support */}
            <div className="flex flex-col gap-3">
              <h4 className="text-cyan-300 font-extrabold tracking-widest mb-2 text-[11px] uppercase">
                Legal & Support
              </h4>
              <Link
                href="/privacy"
                className="flex items-center gap-2.5 text-indigo-100/80 hover:text-white hover:translate-x-1 transition-all"
              >
                <ShieldCheck size={16} className="text-emerald-400" />
                <span>Privacy Policy</span>
              </Link>
              <Link
                href="/terms"
                className="flex items-center gap-2.5 text-indigo-100/80 hover:text-white hover:translate-x-1 transition-all"
              >
                <Scale size={16} className="text-rose-400" />
                <span>Terms of Service</span>
              </Link>
              <a
                href="mailto:ansarisuhel4505@gmail.com"
                className="flex items-center gap-2.5 text-indigo-100/85 hover:text-cyan-300 transition-colors"
              >
                <Mail size={16} className="text-sky-400 shrink-0" />
                <span className="text-xs break-all">ansarisuhel4505@gmail.com</span>
              </a>
            </div>

            {/* 3D Developer Card */}
            <div className="flex flex-col gap-3">
              <h4 className="text-cyan-300 font-extrabold tracking-widest mb-2 text-[11px] uppercase">
                Developer
              </h4>
              <div className="bg-gradient-to-br from-[#16204A]/90 to-[#0C122D]/95 p-4 rounded-2xl border border-indigo-400/30 shadow-[0_7px_0_#040614,0_14px_28px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.16)] hover:-translate-y-1 hover:border-cyan-400/50 transition-all duration-300">
                <p className="text-white font-extrabold text-sm mb-1">Suhel Ansari</p>
                <p className="text-indigo-200/70 text-[11px] leading-relaxed">
                  B.Tech Computer Science & Engineering
                </p>
                <a
                  href="https://suhelansari.tech"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-cyan-300 hover:text-amber-300 mt-3 font-bold transition-colors"
                >
                  suhelansari.tech <ArrowUpRight size={13} />
                </a>
              </div>
            </div>

            {/* Connect Social Pills */}
            <div className="flex flex-col gap-3">
              <h4 className="text-cyan-300 font-extrabold tracking-widest mb-2 text-[11px] uppercase">
                Connect
              </h4>
              <div className="flex flex-col gap-2.5">
                <a
                  href="https://github.com/ansarisuhel4505"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 px-3 py-2 rounded-xl bg-[#11193B]/80 border border-indigo-400/20 hover:border-white/40 text-indigo-100/80 hover:text-white shadow-[0_3px_0_#040614] hover:-translate-y-0.5 transition-all"
                >
                  <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                  </svg>
                  <span className="text-xs font-semibold">GitHub</span>
                </a>
                <a
                  href="https://www.linkedin.com/in/suhelansari-recgonda/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 px-3 py-2 rounded-xl bg-[#11193B]/80 border border-indigo-400/20 hover:border-sky-400/50 text-indigo-100/80 hover:text-sky-300 shadow-[0_3px_0_#040614] hover:-translate-y-0.5 transition-all"
                >
                  <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                  </svg>
                  <span className="text-xs font-semibold">LinkedIn</span>
                </a>
                <a
                  href="https://www.instagram.com/ansarisuhel4505/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 px-3 py-2 rounded-xl bg-[#11193B]/80 border border-indigo-400/20 hover:border-pink-400/50 text-indigo-100/80 hover:text-pink-400 shadow-[0_3px_0_#040614] hover:-translate-y-0.5 transition-all"
                >
                  <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
                  </svg>
                  <span className="text-xs font-semibold">Instagram</span>
                </a>
              </div>
            </div>
          </div>

          <div className="border-t border-indigo-400/15 my-6" />

          {/* Bottom Bar: 3D Language Switcher + Architecture Note */}
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 relative">
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsLangOpen((prev) => !prev)}
                className="flex items-center gap-2.5 bg-[#121A3B]/95 border border-indigo-400/30 hover:border-cyan-400/50 px-4 py-2.5 rounded-xl text-white text-xs font-bold shadow-[0_4px_0_#040614,inset_0_1px_0_rgba(255,255,255,0.12)] active:translate-y-0.5 transition-all notranslate cursor-pointer"
              >
                <Globe size={16} className="text-cyan-300" />
                <span>Translate: {selectedLang}</span>
                <ChevronDown
                  size={14}
                  className={`transform transition-transform text-indigo-300 ${
                    isLangOpen ? 'rotate-180 text-rose-400' : ''
                  }`}
                />
              </button>

              {isLangOpen && (
                <div className="absolute bottom-full left-0 mb-2.5 w-56 bg-[#0F1636]/98 backdrop-blur-xl border border-indigo-400/35 rounded-2xl shadow-[0_12px_35px_rgba(0,0,0,0.75)] py-2 max-h-60 overflow-y-auto z-50 notranslate">
                  {LANGUAGES.map((lang) => (
                    <button
                      type="button"
                      key={lang.code}
                      onClick={() => handleLanguageChange(lang.name, lang.code)}
                      className={`w-full text-left px-4 py-2 text-xs font-medium transition cursor-pointer ${
                        selectedLang === lang.name
                          ? 'bg-indigo-500/25 text-cyan-300 font-bold'
                          : 'text-indigo-100/80 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {lang.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="text-xs text-indigo-200/55 text-center">
              Hybrid browser-side and encrypted temporary cloud document processing.
            </div>
          </div>
        </div>
      </footer>

      {/* Cosmic 3D All Tools Modal */}
      {isToolsModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#030510]/80 backdrop-blur-md p-4"
          onClick={() => setIsToolsModalOpen(false)}
        >
          <div
            className="bg-gradient-to-b from-[#131C44] to-[#0A0F28] border border-indigo-400/35 rounded-3xl shadow-[0_14px_0_#040614,0_30px_70px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.2)] w-full max-w-4xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center bg-[#0C1230]/90 border-b border-indigo-400/20 p-5 px-6">
              <h3 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
                <Sparkles size={19} className="text-amber-300" />
                <span>All {ALL_TOOLS.length} MasterPdf Tools</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsToolsModalOpen(false)}
                aria-label="Close tools list"
                className="text-indigo-200 hover:text-white bg-[#17214D] hover:bg-rose-500/25 border border-indigo-400/30 hover:border-rose-400/50 p-2 rounded-xl transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 max-h-[70vh] overflow-y-auto">
              {ALL_TOOLS.map((tool) => (
                <Link
                  href={tool.path}
                  key={tool.path}
                  onClick={() => setIsToolsModalOpen(false)}
                  className="flex items-center gap-2.5 p-3 border border-indigo-400/20 rounded-xl bg-[#11193D]/85 hover:bg-indigo-500/20 hover:border-cyan-400/50 shadow-[0_4px_0_#050816] hover:-translate-y-0.5 transition-all group"
                >
                  <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-rose-500/25 to-indigo-500/25 border border-rose-400/30 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                    <FileText size={14} className="text-rose-400 group-hover:text-cyan-300" />
                  </span>
                  <span className="font-bold text-indigo-100 group-hover:text-white text-xs truncate">
                    {tool.title}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

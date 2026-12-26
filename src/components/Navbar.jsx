import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useTheme } from 'next-themes';
import { useSession, signIn, signOut } from 'next-auth/react';
import {
  Menu,
  X,
  ChevronDown,
  Moon,
  Sun,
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
  CornerDownLeft,
  Sparkles,
} from 'lucide-react';

const CONVERT_TO_PDF = [
  { href: '/jpg-to-pdf', label: 'JPG to PDF', icon: ImageIcon, color: 'text-amber-400' },
  { href: '/word-to-pdf', label: 'Word to PDF', icon: FileText, color: 'text-sky-400' },
  { href: '/powerpoint-to-pdf', label: 'PowerPoint to PDF', icon: Presentation, color: 'text-orange-400' },
  { href: '/excel-to-pdf', label: 'Excel to PDF', icon: FileSpreadsheet, color: 'text-emerald-400' },
  { href: '/html-to-pdf', label: 'HTML to PDF', icon: Globe, color: 'text-cyan-400' },
];

const CONVERT_FROM_PDF = [
  { href: '/pdf-to-jpg', label: 'PDF to JPG', icon: ImageIcon, color: 'text-yellow-400' },
  { href: '/pdf-to-word', label: 'PDF to Word', icon: FileText, color: 'text-blue-400' },
  { href: '/pdf-to-powerpoint', label: 'PDF to PowerPoint', icon: Presentation, color: 'text-orange-400' },
  { href: '/pdf-to-excel', label: 'PDF to Excel', icon: FileSpreadsheet, color: 'text-green-400' },
  { href: '/pdf-to-pdfa', label: 'PDF to PDF/A', icon: FileDigit, color: 'text-teal-400' },
];

const MEGA_MENU_COLUMNS = [
  [
    {
      heading: 'ORGANIZE PDF',
      items: [
        { href: '/merge-pdf', label: 'Merge PDF', icon: Merge, color: 'text-rose-400' },
        { href: '/split-pdf', label: 'Split / Extract PDF', icon: Scissors, color: 'text-orange-400' },
        { href: '/organize-pdf', label: 'Organize / Remove Pages', icon: Layers, color: 'text-amber-400' },
        { href: '/scan-to-pdf', label: 'Scan to PDF', icon: Scan, color: 'text-orange-300' },
        { href: '/exam-form-kit', label: 'Exam & Form Kit', icon: FileDigit, color: 'text-rose-400' },
      ],
    },
    {
      heading: 'PDF INTELLIGENCE',
      items: [
        { href: '/ai-summarizer', label: 'AI Summarizer', icon: MessageSquare, color: 'text-indigo-400' },
        { href: '/translate-pdf', label: 'Translate PDF', icon: Languages, color: 'text-sky-400' },
        { href: '/pdf-to-markdown', label: 'PDF to Markdown', icon: FileCode2, color: 'text-cyan-300' },
        { href: '/background-remover', label: 'Background Remover', icon: Eraser, color: 'text-pink-400' },
      ],
    },
  ],
  [
    {
      heading: 'OPTIMIZE PDF',
      items: [
        { href: '/compress-pdf', label: 'Compress PDF', icon: Minimize2, color: 'text-emerald-400' },
        { href: '/repair-pdf', label: 'Repair PDF', icon: Wrench, color: 'text-green-400' },
        { href: '/ocr-pdf', label: 'OCR PDF', icon: ScanText, color: 'text-sky-400' },
      ],
    },
  ],
  [
    {
      heading: 'CONVERT TO PDF',
      items: CONVERT_TO_PDF,
    },
  ],
  [
    {
      heading: 'CONVERT FROM PDF',
      items: CONVERT_FROM_PDF,
    },
  ],
  [
    {
      heading: 'EDIT PDF',
      items: [
        { href: '/rotate-pdf', label: 'Rotate PDF', icon: RotateCw, color: 'text-purple-400' },
        { href: '/page-numbers', label: 'Add page numbers', icon: ListOrdered, color: 'text-rose-400' },
        { href: '/watermark', label: 'Add watermark', icon: Type, color: 'text-pink-400' },
        { href: '/crop-pdf', label: 'Crop PDF', icon: Crop, color: 'text-fuchsia-400' },
        { href: '/edit-pdf', label: 'Edit PDF', icon: PenTool, color: 'text-red-400' },
        { href: '/pdf-forms', label: 'PDF Forms', icon: FormInput, color: 'text-violet-400' },
      ],
    },
  ],
  [
    {
      heading: 'PDF SECURITY',
      items: [
        { href: '/unlock-pdf', label: 'Unlock PDF', icon: Unlock, color: 'text-slate-300' },
        { href: '/protect-pdf', label: 'Protect PDF', icon: Lock, color: 'text-indigo-400' },
        { href: '/sign-pdf', label: 'Sign PDF', icon: FileSignature, color: 'text-blue-400' },
        { href: '/redact-pdf', label: 'Redact PDF', icon: Shield, color: 'text-cyan-300' },
        { href: '/compare-pdf', label: 'Compare PDF', icon: SplitSquareHorizontal, color: 'text-violet-400' },
      ],
    },
  ],
];

const MOBILE_TOOL_GROUPS = MEGA_MENU_COLUMNS.flat();

const ALL_SEARCHABLE_TOOLS = MOBILE_TOOL_GROUPS.flatMap((group) =>
  group.items.map((item) => ({
    ...item,
    category: group.heading,
  }))
);

function ToolLinkList({ items, onItemClick, compact = false }) {
  return (
    <ul className={`space-y-1 ${compact ? 'ml-1' : ''}`}>
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onItemClick}
              className={`group flex items-center rounded-xl font-medium text-indigo-100/85 hover:text-white border border-transparent hover:border-indigo-400/30 hover:bg-indigo-500/15 transition-all duration-200 ${
                compact ? 'gap-2.5 p-2 text-[13px]' : 'gap-3 p-2.5 text-[14px]'
              }`}
            >
              <span className="w-7 h-7 rounded-lg bg-[#16204A]/90 border border-indigo-400/20 flex items-center justify-center shrink-0 group-hover:scale-110 group-hover:border-cyan-400/40 transition-all">
                <Icon size={compact ? 15 : 16} className={`${item.color}`} />
              </span>
              <span className="truncate">{item.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function UserAvatar({ user, sizeClass = 'w-9 h-9' }) {
  if (user?.image) {
    return (
      <img
        src={user.image}
        alt={user.name || 'User profile'}
        referrerPolicy="no-referrer"
        className={`${sizeClass} rounded-xl border border-cyan-400/50 shadow-[0_0_12px_rgba(56,189,248,0.3)] object-cover`}
      />
    );
  }
  const initial = (user?.name || user?.email || 'U').charAt(0).toUpperCase();
  return (
    <div
      className={`${sizeClass} rounded-xl bg-gradient-to-br from-rose-500 to-fuchsia-600 text-white border border-white/25 shadow-[0_3px_0_#881337,0_6px_14px_rgba(244,63,94,0.4)] flex items-center justify-center font-extrabold text-sm`}
      aria-hidden="true"
    >
      {initial}
    </div>
  );
}

export default function Navbar() {
  const router = useRouter();
  const { data: session } = useSession();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [mobileConvertOpen, setMobileConvertOpen] = useState(false);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);

  // Global Ctrl+K Command Palette state
  const [isCmdOpen, setIsCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [cmdIndex, setCmdIndex] = useState(0);
  const cmdInputRef = useRef(null);

  const cmdResults = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    if (!q) return ALL_SEARCHABLE_TOOLS;
    return ALL_SEARCHABLE_TOOLS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.href.toLowerCase().includes(q)
    );
  }, [cmdQuery]);

  useEffect(() => {
    setMounted(true);
  }, []);

  const closeAllMenus = useCallback(() => {
    setActiveDropdown(null);
    setIsSidebarOpen(false);
    setMobileConvertOpen(false);
    setMobileToolsOpen(false);
  }, []);

  const toggleSidebar = useCallback((open) => {
    setIsSidebarOpen(open);
    if (open) {
      setActiveDropdown(null);
    } else {
      setMobileConvertOpen(false);
      setMobileToolsOpen(false);
    }
  }, []);

  const closeSidebar = useCallback(() => toggleSidebar(false), [toggleSidebar]);

  useEffect(() => {
    if (!isSidebarOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isSidebarOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCmdOpen((prev) => !prev);
        setCmdQuery('');
        setCmdIndex(0);
        setActiveDropdown(null);
        setIsSidebarOpen(false);
        return;
      }
      if (e.key === 'Escape') {
        setIsCmdOpen(false);
        closeAllMenus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [closeAllMenus]);

  useEffect(() => {
    if (isCmdOpen) {
      setTimeout(() => cmdInputRef.current?.focus(), 30);
    }
  }, [isCmdOpen]);

  const handleCmdKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setCmdIndex((prev) => (cmdResults.length ? (prev + 1) % cmdResults.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setCmdIndex((prev) =>
        cmdResults.length ? (prev - 1 + cmdResults.length) % cmdResults.length : 0
      );
    } else if (e.key === 'Enter' && cmdResults[cmdIndex]) {
      e.preventDefault();
      const target = cmdResults[cmdIndex].href;
      setIsCmdOpen(false);
      setCmdQuery('');
      router.push(target);
    }
  };

  const isDark = resolvedTheme === 'dark';

  return (
    <>
      <nav
        aria-label="Primary navigation"
        className="flex items-center justify-between px-4 sm:px-6 bg-[#080D24]/85 backdrop-blur-xl border-b border-indigo-400/20 shadow-[0_10px_35px_rgba(0,0,0,0.55),inset_0_-1px_0_rgba(255,255,255,0.06)] fixed w-full top-0 z-40 h-[72px]"
      >
        {/* Subtle Neon Top Accent Hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-rose-500 via-indigo-500 to-cyan-400 opacity-80"
        />

        {/* Left side: Logo & Desktop Links */}
        <div className="flex items-center gap-4 sm:gap-6 h-full">
          <button
            type="button"
            onClick={() => toggleSidebar(true)}
            aria-label="Open menu"
            aria-expanded={isSidebarOpen}
            className={`md:hidden p-2 rounded-xl bg-[#121A3B] border border-indigo-400/25 text-indigo-100 hover:text-cyan-300 shadow-[0_3px_0_#050816] active:translate-y-0.5 transition-all duration-300 cursor-pointer ${
              isSidebarOpen ? 'rotate-90 opacity-0' : 'rotate-0 opacity-100'
            }`}
          >
            <Menu size={22} />
          </button>

          <Link
            href="/"
            onClick={closeAllMenus}
            className="flex items-center gap-2.5 shrink-0 group"
          >
            <div className="w-9 h-9 bg-gradient-to-br from-rose-500 via-red-500 to-fuchsia-600 rounded-xl border border-white/30 flex items-center justify-center text-white font-black text-xl shadow-[0_4px_0_#881337,0_8px_18px_rgba(244,63,94,0.5)] group-hover:-translate-y-0.5 group-hover:scale-105 transition-all duration-200">
              M
            </div>
            <span className="text-xl font-black text-white tracking-tight">
              MASTER
              <span className="bg-gradient-to-r from-rose-400 via-orange-400 to-amber-300 bg-clip-text text-transparent">
                PDF
              </span>
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center h-full ml-3 font-bold text-[13px] tracking-wide text-indigo-100/85">
            <Link
              href="/merge-pdf"
              className="px-3 h-full flex items-center hover:text-cyan-300 transition-colors"
            >
              MERGE PDF
            </Link>
            <Link
              href="/split-pdf"
              className="px-3 h-full flex items-center hover:text-cyan-300 transition-colors"
            >
              SPLIT PDF
            </Link>
            <Link
              href="/compress-pdf"
              className="px-3 h-full flex items-center hover:text-cyan-300 transition-colors"
            >
              COMPRESS PDF
            </Link>

            {/* Desktop: CONVERT PDF Dropdown */}
            <div
              className="relative h-full flex items-center"
              onMouseEnter={() => setActiveDropdown('convert')}
              onMouseLeave={() => setActiveDropdown(null)}
            >
              <button
                type="button"
                aria-haspopup="true"
                aria-expanded={activeDropdown === 'convert'}
                onClick={() =>
                  setActiveDropdown((prev) => (prev === 'convert' ? null : 'convert'))
                }
                className={`px-3 h-full flex items-center gap-1 bg-transparent border-none cursor-pointer transition-colors ${
                  activeDropdown === 'convert' ? 'text-cyan-300' : 'hover:text-cyan-300'
                }`}
              >
                CONVERT PDF
                <ChevronDown
                  size={15}
                  className={`transition-transform duration-200 ${
                    activeDropdown === 'convert' ? 'rotate-180 text-rose-400' : ''
                  }`}
                />
              </button>

              {activeDropdown === 'convert' && (
                <div className="absolute top-full left-1/2 -translate-x-1/2 bg-[#0D1433]/98 backdrop-blur-2xl shadow-[0_14px_0_#040714,0_28px_60px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.16)] border border-indigo-400/30 rounded-2xl p-6 w-[570px] flex gap-8 z-50">
                  <div className="flex-1">
                    <p className="text-cyan-300 font-extrabold text-[11px] tracking-widest mb-3 uppercase">
                      CONVERT TO PDF
                    </p>
                    <ToolLinkList
                      items={CONVERT_TO_PDF}
                      onItemClick={() => setActiveDropdown(null)}
                    />
                  </div>
                  <div className="w-px bg-indigo-400/15" />
                  <div className="flex-1">
                    <p className="text-rose-300 font-extrabold text-[11px] tracking-widest mb-3 uppercase">
                      CONVERT FROM PDF
                    </p>
                    <ToolLinkList
                      items={CONVERT_FROM_PDF}
                      onItemClick={() => setActiveDropdown(null)}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Desktop: ALL PDF TOOLS Mega Menu Trigger */}
            <div
              className="relative h-full flex items-center"
              onMouseEnter={() => setActiveDropdown('allTools')}
              onMouseLeave={() => setActiveDropdown(null)}
            >
              <button
                type="button"
                aria-haspopup="true"
                aria-expanded={activeDropdown === 'allTools'}
                onClick={() =>
                  setActiveDropdown((prev) => (prev === 'allTools' ? null : 'allTools'))
                }
                className={`px-3 h-full flex items-center gap-1 bg-transparent border-none cursor-pointer transition-colors ${
                  activeDropdown === 'allTools' ? 'text-cyan-300' : 'hover:text-cyan-300'
                }`}
              >
                ALL PDF TOOLS
                <ChevronDown
                  size={15}
                  className={`transition-transform duration-200 ${
                    activeDropdown === 'allTools' ? 'rotate-180 text-rose-400' : ''
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Right side: Quick Search (Ctrl+K), Theme Toggle & 3D Auth */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => {
              setIsCmdOpen(true);
              setCmdQuery('');
              setCmdIndex(0);
            }}
            aria-label="Quick search tools (Ctrl+K)"
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#121A3B]/90 hover:bg-[#192350] border border-indigo-400/30 hover:border-cyan-400/50 text-indigo-100 text-xs font-bold shadow-[0_3px_0_#050816,inset_0_1px_0_rgba(255,255,255,0.12)] active:translate-y-0.5 transition-all cursor-pointer"
          >
            <Search size={15} className="text-cyan-300" />
            <span className="hidden lg:inline text-indigo-100/85">Search tools...</span>
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-extrabold bg-[#080D24] border border-indigo-400/35 rounded-md text-cyan-300">
              Ctrl K
            </kbd>
          </button>

          {mounted && (
            <button
              type="button"
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-xl bg-[#121A3B]/90 hover:bg-[#192350] border border-indigo-400/30 hover:border-amber-400/50 shadow-[0_3px_0_#050816,inset_0_1px_0_rgba(255,255,255,0.12)] active:translate-y-0.5 transition-all cursor-pointer"
            >
              {isDark ? (
                <Sun size={18} className="text-amber-300" />
              ) : (
                <Moon size={18} className="text-cyan-300" />
              )}
            </button>
          )}

          {!session ? (
            <>
              <button
                type="button"
                onClick={() => signIn('google')}
                className="hidden md:block px-3 py-2 text-indigo-100/90 font-bold text-sm hover:text-cyan-300 transition cursor-pointer"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => signIn('google')}
                className="hidden md:inline-flex items-center gap-1.5 bg-gradient-to-r from-rose-500 via-fuchsia-600 to-indigo-600 hover:brightness-110 text-white font-extrabold text-sm py-2 px-5 rounded-xl border border-white/25 shadow-[0_4px_0_#4c1d95,0_10px_22px_rgba(236,72,153,0.45),inset_0_1px_0_rgba(255,255,255,0.35)] active:translate-y-0.5 transition-all cursor-pointer"
              >
                Sign up
              </button>
            </>
          ) : (
            <div className="hidden md:flex items-center gap-3">
              <UserAvatar user={session.user} />
              <button
                type="button"
                onClick={() => signOut()}
                className="px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-400/35 text-rose-300 font-bold hover:bg-rose-500 hover:text-white transition text-xs cursor-pointer"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </nav>

      {/* Desktop: ALL PDF TOOLS Cosmic 3D Mega Menu */}
      <div
        className={`hidden md:block fixed top-[72px] left-0 w-full bg-[#0A102B]/98 backdrop-blur-2xl shadow-[0_25px_60px_rgba(0,0,0,0.75)] border-b border-indigo-400/30 z-30 transition-all duration-300 origin-top overflow-hidden ${
          activeDropdown === 'allTools'
            ? 'opacity-100 max-h-[820px] visible'
            : 'opacity-0 max-h-0 invisible'
        }`}
        onMouseEnter={() => setActiveDropdown('allTools')}
        onMouseLeave={() => setActiveDropdown(null)}
      >
        <div className="max-w-[1400px] mx-auto p-8 xl:p-10 grid grid-cols-6 gap-6">
          {MEGA_MENU_COLUMNS.map((column, colIdx) => (
            <div key={colIdx}>
              {column.map((group, grpIdx) => (
                <div key={group.heading} className={grpIdx > 0 ? 'mt-7' : ''}>
                  <p className="text-cyan-300 font-extrabold text-[11px] tracking-widest mb-3 uppercase">
                    {group.heading}
                  </p>
                  <ToolLinkList
                    items={group.items}
                    onItemClick={() => setActiveDropdown(null)}
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Mobile Sidebar Overlay */}
      <div
        className={`fixed inset-0 bg-[#030510]/75 backdrop-blur-md z-50 transition-opacity duration-300 md:hidden ${
          isSidebarOpen ? 'opacity-100 visible' : 'opacity-0 invisible'
        }`}
        onClick={closeSidebar}
        aria-hidden="true"
      />

      {/* Mobile Cosmic 3D Sidebar Drawer */}
      <aside
        aria-label="Mobile navigation menu"
        className={`fixed top-0 right-0 h-[100dvh] w-4/5 max-w-[300px] bg-gradient-to-b from-[#0E1538] via-[#090F29] to-[#060918] border-l border-indigo-400/25 shadow-[-20px_0_45px_rgba(0,0,0,0.75)] z-50 flex flex-col transform transition-transform duration-300 ease-in-out md:hidden ${
          isSidebarOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between p-5 bg-[#080D24]/90 border-b border-indigo-400/20">
          <span className="font-extrabold text-cyan-300 tracking-widest text-xs flex items-center gap-2">
            <Sparkles size={14} className="text-rose-400" /> NAVIGATION
          </span>
          <button
            type="button"
            onClick={closeSidebar}
            aria-label="Close menu"
            className="text-indigo-200 hover:text-white p-1.5 rounded-xl bg-[#151F47] border border-indigo-400/25 hover:border-rose-400/50 transition cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex flex-col gap-1.5 p-4 flex-1 overflow-y-auto pb-10">
          <Link
            href="/merge-pdf"
            onClick={closeSidebar}
            className="p-3 rounded-xl hover:bg-indigo-500/15 border border-transparent hover:border-indigo-400/25 transition font-bold text-sm text-indigo-100 hover:text-cyan-300"
          >
            MERGE PDF
          </Link>
          <Link
            href="/split-pdf"
            onClick={closeSidebar}
            className="p-3 rounded-xl hover:bg-indigo-500/15 border border-transparent hover:border-indigo-400/25 transition font-bold text-sm text-indigo-100 hover:text-cyan-300"
          >
            SPLIT PDF
          </Link>
          <Link
            href="/compress-pdf"
            onClick={closeSidebar}
            className="p-3 rounded-xl hover:bg-indigo-500/15 border border-transparent hover:border-indigo-400/25 transition font-bold text-sm text-indigo-100 hover:text-cyan-300"
          >
            COMPRESS PDF
          </Link>

          {/* Mobile: CONVERT PDF Accordion */}
          <div className="border-b border-indigo-400/15 pb-1">
            <button
              type="button"
              aria-expanded={mobileConvertOpen}
              onClick={() => {
                setMobileConvertOpen((prev) => !prev);
                setMobileToolsOpen(false);
              }}
              className="p-3 w-full flex items-center justify-between rounded-xl hover:bg-indigo-500/15 transition font-bold text-sm text-indigo-100 hover:text-cyan-300 cursor-pointer"
            >
              <span>CONVERT PDF</span>
              <ChevronDown
                size={16}
                className={`transition-transform duration-200 ${
                  mobileConvertOpen ? 'rotate-180 text-rose-400' : ''
                }`}
              />
            </button>

            {mobileConvertOpen && (
              <div className="px-2.5 pb-3 bg-[#080D24]/80 border border-indigo-400/20 mt-1 rounded-xl">
                <p className="text-cyan-300 font-extrabold text-[11px] tracking-widest mt-3 mb-2">
                  CONVERT TO PDF
                </p>
                <ToolLinkList items={CONVERT_TO_PDF} onItemClick={closeSidebar} compact />
                <p className="text-rose-300 font-extrabold text-[11px] tracking-widest mt-4 mb-2">
                  CONVERT FROM PDF
                </p>
                <ToolLinkList items={CONVERT_FROM_PDF} onItemClick={closeSidebar} compact />
              </div>
            )}
          </div>

          {/* Mobile: ALL PDF TOOLS Accordion */}
          <div className="border-b border-indigo-400/15 pb-1">
            <button
              type="button"
              aria-expanded={mobileToolsOpen}
              onClick={() => {
                setMobileToolsOpen((prev) => !prev);
                setMobileConvertOpen(false);
              }}
              className="p-3 w-full flex items-center justify-between rounded-xl hover:bg-indigo-500/15 transition font-bold text-sm text-indigo-100 hover:text-cyan-300 cursor-pointer"
            >
              <span>ALL PDF TOOLS</span>
              <ChevronDown
                size={16}
                className={`transition-transform duration-200 ${
                  mobileToolsOpen ? 'rotate-180 text-rose-400' : ''
                }`}
              />
            </button>

            {mobileToolsOpen && (
              <div className="px-2.5 pb-3 bg-[#080D24]/80 border border-indigo-400/20 mt-1 rounded-xl max-h-[55vh] overflow-y-auto">
                {MOBILE_TOOL_GROUPS.map((group) => (
                  <div key={group.heading} className="pt-2">
                    <p className="text-cyan-300 font-extrabold text-[11px] tracking-widest mb-2 mt-1">
                      {group.heading}
                    </p>
                    <ToolLinkList items={group.items} onItemClick={closeSidebar} compact />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Mobile 3D Auth Buttons */}
          <div className="flex flex-col gap-3 mt-5 pt-5 border-t border-indigo-400/20 px-1">
            {!session ? (
              <>
                <button
                  type="button"
                  onClick={() => signIn('google')}
                  className="w-full text-center text-indigo-100 font-bold bg-[#141D42] border border-indigo-400/30 py-3 rounded-xl shadow-[0_4px_0_#050816] hover:border-cyan-400/50 active:translate-y-0.5 transition cursor-pointer"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => signIn('google')}
                  className="w-full text-center bg-gradient-to-r from-rose-500 via-fuchsia-600 to-indigo-600 text-white font-extrabold py-3 rounded-xl border border-white/25 shadow-[0_4px_0_#4c1d95,0_10px_22px_rgba(236,72,153,0.4)] active:translate-y-0.5 transition cursor-pointer"
                >
                  Sign up
                </button>
              </>
            ) : (
              <div className="flex flex-col items-center gap-3 w-full">
                <div className="flex items-center gap-3 justify-center w-full bg-[#121A3B] border border-indigo-400/25 py-3 px-3 rounded-xl">
                  <UserAvatar user={session.user} />
                  <span className="font-bold text-white text-sm truncate">
                    {session.user?.name || session.user?.email}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => signOut()}
                  className="w-full text-center bg-rose-500/15 text-rose-300 border border-rose-400/35 font-bold py-3 rounded-xl hover:bg-rose-500 hover:text-white transition cursor-pointer"
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Global Ctrl+K Cosmic 3D Command Palette */}
      {isCmdOpen && (
        <div
          className="fixed inset-0 z-[120] bg-[#030510]/80 backdrop-blur-md flex items-start justify-center pt-16 sm:pt-24 px-4"
          onClick={() => setIsCmdOpen(false)}
        >
          <div
            className="w-full max-w-xl bg-gradient-to-b from-[#131C44] to-[#0B102B] border border-indigo-400/40 rounded-2xl shadow-[0_14px_0_#040714,0_30px_70px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.2)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-4 border-b border-indigo-400/20 bg-[#0D1433]/80">
              <Search size={19} className="text-cyan-300 shrink-0" />
              <input
                ref={cmdInputRef}
                type="text"
                value={cmdQuery}
                onChange={(e) => {
                  setCmdQuery(e.target.value);
                  setCmdIndex(0);
                }}
                onKeyDown={handleCmdKeyDown}
                placeholder={`Jump to any of ${ALL_SEARCHABLE_TOOLS.length} PDF, OCR, or AI tools...`}
                aria-label="Search tools"
                className="flex-1 bg-transparent outline-none text-sm text-white placeholder:text-indigo-200/50"
              />
              <button
                type="button"
                onClick={() => setIsCmdOpen(false)}
                className="text-[11px] font-extrabold text-cyan-300 hover:text-white px-2 py-1 bg-[#080D24] border border-indigo-400/35 rounded-lg cursor-pointer"
              >
                ESC
              </button>
            </div>

            <div className="max-h-[55vh] overflow-y-auto p-2.5">
              {cmdResults.length === 0 ? (
                <p className="text-center text-sm text-indigo-200/70 py-10">
                  No tools found for &ldquo;{cmdQuery}&rdquo;.
                </p>
              ) : (
                <ul className="space-y-1">
                  {cmdResults.map((tool, idx) => {
                    const Icon = tool.icon;
                    const active = idx === cmdIndex;
                    return (
                      <li key={tool.href}>
                        <button
                          type="button"
                          onMouseEnter={() => setCmdIndex(idx)}
                          onClick={() => {
                            setIsCmdOpen(false);
                            setCmdQuery('');
                            router.push(tool.href);
                          }}
                          className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                            active
                              ? 'bg-gradient-to-r from-rose-500/25 via-indigo-500/25 to-cyan-500/20 border-cyan-400/50 text-white shadow-[0_4px_15px_rgba(56,189,248,0.18)]'
                              : 'border-transparent hover:bg-white/5 text-indigo-100/85'
                          }`}
                        >
                          <span className="flex items-center gap-3 min-w-0">
                            <span className="w-8 h-8 rounded-lg bg-[#16204A] border border-indigo-400/25 flex items-center justify-center shrink-0">
                              <Icon size={17} className={tool.color} />
                            </span>
                            <span className="font-bold text-sm truncate">{tool.label}</span>
                          </span>
                          <span className="flex items-center gap-2 shrink-0">
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-300/75">
                              {tool.category}
                            </span>
                            {active && <CornerDownLeft size={14} className="text-cyan-300" />}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="px-4 py-2.5 bg-[#080D24]/90 border-t border-indigo-400/20 flex items-center justify-between text-[11px] font-semibold text-indigo-300/80">
              <span>Use ↑↓ arrows and Enter to open</span>
              <span className="text-cyan-300">
                {ALL_SEARCHABLE_TOOLS.length} Tools • MasterPdf
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

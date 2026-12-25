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
} from 'lucide-react';

const CONVERT_TO_PDF = [
  { href: '/jpg-to-pdf', label: 'JPG to PDF', icon: ImageIcon, color: 'text-yellow-500' },
  { href: '/word-to-pdf', label: 'Word to PDF', icon: FileText, color: 'text-blue-500' },
  { href: '/powerpoint-to-pdf', label: 'PowerPoint to PDF', icon: Presentation, color: 'text-orange-400' },
  { href: '/excel-to-pdf', label: 'Excel to PDF', icon: FileSpreadsheet, color: 'text-green-400' },
  { href: '/html-to-pdf', label: 'HTML to PDF', icon: Globe, color: 'text-blue-400' },
];

const CONVERT_FROM_PDF = [
  { href: '/pdf-to-jpg', label: 'PDF to JPG', icon: ImageIcon, color: 'text-yellow-600' },
  { href: '/pdf-to-word', label: 'PDF to Word', icon: FileText, color: 'text-blue-600' },
  { href: '/pdf-to-powerpoint', label: 'PDF to PowerPoint', icon: Presentation, color: 'text-orange-600' },
  { href: '/pdf-to-excel', label: 'PDF to Excel', icon: FileSpreadsheet, color: 'text-green-500' },
  { href: '/pdf-to-pdfa', label: 'PDF to PDF/A', icon: FileDigit, color: 'text-teal-600' },
];

// 6 desktop columns covering all 32 valid tool routes (zero broken or duplicate URLs)
const MEGA_MENU_COLUMNS = [
  [
    {
      heading: 'ORGANIZE PDF',
      items: [
        { href: '/merge-pdf', label: 'Merge PDF', icon: Merge, color: 'text-red-500' },
        { href: '/split-pdf', label: 'Split / Extract PDF', icon: Scissors, color: 'text-orange-500' },
        { href: '/organize-pdf', label: 'Organize / Remove Pages', icon: Layers, color: 'text-orange-700' },
        { href: '/scan-to-pdf', label: 'Scan to PDF', icon: Scan, color: 'text-orange-500' },
        { href: '/exam-form-kit', label: 'Exam & Form Kit', icon: FileDigit, color: 'text-red-600' },
      ],
    },
    {
      heading: 'PDF INTELLIGENCE',
      items: [
        { href: '/ai-summarizer', label: 'AI Summarizer', icon: MessageSquare, color: 'text-indigo-600' },
        { href: '/translate-pdf', label: 'Translate PDF', icon: Languages, color: 'text-blue-500' },
        { href: '/pdf-to-markdown', label: 'PDF to Markdown', icon: FileCode2, color: 'text-gray-700' },
        { href: '/background-remover', label: 'Background Remover', icon: Eraser, color: 'text-pink-600' },
        
      ],
    },
  ],
  [
    {
      heading: 'OPTIMIZE PDF',
      items: [
        { href: '/compress-pdf', label: 'Compress PDF', icon: Minimize2, color: 'text-green-600' },
        { href: '/repair-pdf', label: 'Repair PDF', icon: Wrench, color: 'text-green-700' },
        { href: '/ocr-pdf', label: 'OCR PDF', icon: ScanText, color: 'text-blue-600' },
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
        { href: '/rotate-pdf', label: 'Rotate PDF', icon: RotateCw, color: 'text-purple-600' },
        { href: '/page-numbers', label: 'Add page numbers', icon: ListOrdered, color: 'text-red-600' },
        { href: '/watermark', label: 'Add watermark', icon: Type, color: 'text-pink-600' },
        { href: '/crop-pdf', label: 'Crop PDF', icon: Crop, color: 'text-pink-500' },
        { href: '/edit-pdf', label: 'Edit PDF', icon: PenTool, color: 'text-red-400' },
        { href: '/pdf-forms', label: 'PDF Forms', icon: FormInput, color: 'text-purple-500' },
      ],
    },
  ],
  [
    {
      heading: 'PDF SECURITY',
      items: [
        { href: '/unlock-pdf', label: 'Unlock PDF', icon: Unlock, color: 'text-gray-500' },
        { href: '/protect-pdf', label: 'Protect PDF', icon: Lock, color: 'text-blue-800' },
        { href: '/sign-pdf', label: 'Sign PDF', icon: FileSignature, color: 'text-blue-700' },
        { href: '/redact-pdf', label: 'Redact PDF', icon: Shield, color: 'text-gray-800' },
        { href: '/compare-pdf', label: 'Compare PDF', icon: SplitSquareHorizontal, color: 'text-indigo-500' },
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
              className={`flex items-center rounded-lg font-medium text-gray-800 transition-colors hover:bg-gray-200 dark:hover:bg-slate-800 ${
                compact ? 'gap-2 p-2 text-[13px]' : 'gap-3 p-2 text-[14px]'
              }`}
            >
              <Icon size={compact ? 16 : 18} className={`${item.color} shrink-0`} />
              <span>{item.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function UserAvatar({ user, sizeClass = 'w-8 h-8' }) {
  if (user?.image) {
    return (
      <img
        src={user.image}
        alt={user.name || 'User profile'}
        referrerPolicy="no-referrer"
        className={`${sizeClass} rounded-full border border-gray-300 object-cover`}
      />
    );
  }
  const initial = (user?.name || user?.email || 'U').charAt(0).toUpperCase();
  return (
    <div
      className={`${sizeClass} rounded-full bg-[#E5322D] text-white flex items-center justify-center font-bold text-sm`}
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

  // Lock body scroll when mobile sidebar is open (with clean unmount restore)
  useEffect(() => {
    if (!isSidebarOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isSidebarOpen]);

  // Global Ctrl+K / Cmd+K shortcut & Escape handler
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
        className="flex items-center justify-between px-4 sm:px-6 bg-white border-b border-gray-200 shadow-sm fixed w-full top-0 z-40 h-[72px]"
      >
        {/* Left side: Logo & Desktop Links */}
        <div className="flex items-center gap-4 sm:gap-6 h-full">
          <button
            type="button"
            onClick={() => toggleSidebar(true)}
            aria-label="Open menu"
            aria-expanded={isSidebarOpen}
            className={`md:hidden text-gray-700 hover:text-gray-900 transition-transform duration-300 cursor-pointer ${
              isSidebarOpen ? 'rotate-90 opacity-0' : 'rotate-0 opacity-100'
            }`}
          >
            <Menu size={26} />
          </button>

          <Link href="/" onClick={closeAllMenus} className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 bg-[#E5322D] rounded flex items-center justify-center text-white font-bold text-xl shadow-sm">
              M
            </div>
            <span className="text-xl font-bold text-gray-900 tracking-tight">
              MASTER<span className="text-[#E5322D]">PDF</span>
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center h-full ml-4 font-semibold text-sm text-gray-700">
            <Link
              href="/merge-pdf"
              className="px-3 h-full flex items-center hover:text-[#E5322D] transition-colors"
            >
              MERGE PDF
            </Link>
            <Link
              href="/split-pdf"
              className="px-3 h-full flex items-center hover:text-[#E5322D] transition-colors"
            >
              SPLIT PDF
            </Link>
            <Link
              href="/compress-pdf"
              className="px-3 h-full flex items-center hover:text-[#E5322D] transition-colors"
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
                  activeDropdown === 'convert' ? 'text-[#E5322D]' : 'hover:text-[#E5322D]'
                }`}
              >
                CONVERT PDF
                <ChevronDown
                  size={16}
                  className={`transition-transform duration-200 ${
                    activeDropdown === 'convert' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {activeDropdown === 'convert' && (
                <div className="absolute top-full left-1/2 -translate-x-1/2 bg-white shadow-[0_10px_40px_rgba(0,0,0,0.12)] border border-gray-100 rounded-b-xl p-6 w-[560px] flex gap-10 z-50">
                  <div className="flex-1">
                    <p className="text-gray-400 font-bold text-xs tracking-wider mb-3">
                      CONVERT TO PDF
                    </p>
                    <ToolLinkList
                      items={CONVERT_TO_PDF}
                      onItemClick={() => setActiveDropdown(null)}
                    />
                  </div>
                  <div className="flex-1">
                    <p className="text-gray-400 font-bold text-xs tracking-wider mb-3">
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
                  activeDropdown === 'allTools' ? 'text-[#E5322D]' : 'hover:text-[#E5322D]'
                }`}
              >
                ALL PDF TOOLS
                <ChevronDown
                  size={16}
                  className={`transition-transform duration-200 ${
                    activeDropdown === 'allTools' ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Right side: Quick Search (Ctrl+K), Dark Mode Toggle & Auth */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => {
              setIsCmdOpen(true);
              setCmdQuery('');
              setCmdIndex(0);
            }}
            aria-label="Quick search tools (Ctrl+K)"
            className="inline-flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-gray-200 dark:border-slate-700 text-gray-600 text-xs font-semibold transition cursor-pointer"
          >
            <Search size={15} className="text-gray-500" />
            <span className="hidden lg:inline">Search tools...</span>
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-bold bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-600 rounded text-gray-500">
              Ctrl K
            </kbd>
          </button>
          {mounted && (
            <button
              type="button"
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-full bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition cursor-pointer"
            >
              {isDark ? (
                <Sun size={20} className="text-yellow-400" />
              ) : (
                <Moon size={20} className="text-gray-700" />
              )}
            </button>
          )}

          {!session ? (
            <>
              <button
                type="button"
                onClick={() => signIn('google')}
                className="hidden md:block text-gray-700 font-bold hover:text-gray-900 transition cursor-pointer"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => signIn('google')}
                className="hidden md:block bg-[#E5322D] hover:bg-red-700 text-white font-bold py-2 px-5 rounded-md transition shadow-sm hover:shadow-md cursor-pointer"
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
                className="text-gray-700 font-bold hover:text-[#E5322D] transition text-sm cursor-pointer"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </nav>

      {/* Desktop: ALL PDF TOOLS Mega Menu */}
      <div
        className={`hidden md:block fixed top-[72px] left-0 w-full bg-[#F5F5F7] shadow-[0_15px_30px_rgba(0,0,0,0.12)] border-t border-gray-200 z-30 transition-all duration-300 origin-top overflow-hidden ${
          activeDropdown === 'allTools'
            ? 'opacity-100 max-h-[800px] visible'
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
                  <p className="text-gray-500 font-bold text-xs tracking-wider mb-3">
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
        className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-50 transition-opacity duration-300 md:hidden ${
          isSidebarOpen ? 'opacity-100 visible' : 'opacity-0 invisible'
        }`}
        onClick={closeSidebar}
        aria-hidden="true"
      />

      {/* Mobile Sidebar Drawer */}
      <aside
        aria-label="Mobile navigation menu"
        className={`fixed top-0 right-0 h-[100dvh] w-3/4 max-w-[290px] bg-[#F8F9FA] shadow-[-15px_0_30px_rgba(0,0,0,0.15)] z-50 flex flex-col transform transition-transform duration-300 ease-in-out md:hidden ${
          isSidebarOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between p-5 bg-white border-b border-gray-200 shadow-sm">
          <span className="font-bold text-gray-800 tracking-wider text-sm">MENU</span>
          <button
            type="button"
            onClick={closeSidebar}
            aria-label="Close menu"
            className="text-gray-500 hover:text-[#E5322D] p-1 rounded-full hover:bg-red-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X size={24} />
          </button>
        </div>

        <div className="flex flex-col gap-1.5 p-4 flex-1 overflow-y-auto pb-10">
          <Link
            href="/merge-pdf"
            onClick={closeSidebar}
            className="p-3 rounded-lg hover:bg-white dark:hover:bg-slate-800 transition font-semibold text-gray-700 hover:text-[#E5322D]"
          >
            MERGE PDF
          </Link>
          <Link
            href="/split-pdf"
            onClick={closeSidebar}
            className="p-3 rounded-lg hover:bg-white dark:hover:bg-slate-800 transition font-semibold text-gray-700 hover:text-[#E5322D]"
          >
            SPLIT PDF
          </Link>
          <Link
            href="/compress-pdf"
            onClick={closeSidebar}
            className="p-3 rounded-lg hover:bg-white dark:hover:bg-slate-800 transition font-semibold text-gray-700 hover:text-[#E5322D]"
          >
            COMPRESS PDF
          </Link>

          {/* Mobile: CONVERT PDF Accordion */}
          <div className="border-b border-gray-200 pb-1">
            <button
              type="button"
              aria-expanded={mobileConvertOpen}
              onClick={() => {
                setMobileConvertOpen((prev) => !prev);
                setMobileToolsOpen(false);
              }}
              className="p-3 w-full flex items-center justify-between rounded-lg hover:bg-white dark:hover:bg-slate-800 transition font-semibold text-gray-700 hover:text-[#E5322D] cursor-pointer"
            >
              <span>CONVERT PDF</span>
              <ChevronDown
                size={16}
                className={`transition-transform duration-200 ${
                  mobileConvertOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {mobileConvertOpen && (
              <div className="px-3 pb-3 bg-[#F5F5F7] border-t border-gray-100 mt-1 rounded-lg">
                <p className="text-gray-400 font-bold text-xs tracking-wider mt-3 mb-2">
                  CONVERT TO PDF
                </p>
                <ToolLinkList items={CONVERT_TO_PDF} onItemClick={closeSidebar} compact />
                <p className="text-gray-400 font-bold text-xs tracking-wider mt-4 mb-2">
                  CONVERT FROM PDF
                </p>
                <ToolLinkList items={CONVERT_FROM_PDF} onItemClick={closeSidebar} compact />
              </div>
            )}
          </div>

          {/* Mobile: ALL PDF TOOLS Accordion */}
          <div className="border-b border-gray-200 pb-1">
            <button
              type="button"
              aria-expanded={mobileToolsOpen}
              onClick={() => {
                setMobileToolsOpen((prev) => !prev);
                setMobileConvertOpen(false);
              }}
              className="p-3 w-full flex items-center justify-between rounded-lg hover:bg-white dark:hover:bg-slate-800 transition font-semibold text-gray-700 hover:text-[#E5322D] cursor-pointer"
            >
              <span>ALL PDF TOOLS</span>
              <ChevronDown
                size={16}
                className={`transition-transform duration-200 ${
                  mobileToolsOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {mobileToolsOpen && (
              <div className="px-3 pb-3 bg-[#F5F5F7] border-t border-gray-100 mt-1 rounded-lg max-h-[55vh] overflow-y-auto">
                {MOBILE_TOOL_GROUPS.map((group) => (
                  <div key={group.heading} className="pt-2">
                    <p className="text-gray-500 font-bold text-xs tracking-wider mb-2 mt-1">
                      {group.heading}
                    </p>
                    <ToolLinkList items={group.items} onItemClick={closeSidebar} compact />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Mobile Auth Buttons */}
          <div className="flex flex-col gap-3 mt-5 pt-5 border-t border-gray-200 px-1">
            {!session ? (
              <>
                <button
                  type="button"
                  onClick={() => signIn('google')}
                  className="w-full text-center text-gray-700 font-bold bg-white border border-gray-300 py-3 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => signIn('google')}
                  className="w-full text-center bg-[#E5322D] text-white font-bold py-3 rounded-lg hover:bg-red-700 shadow-md transition cursor-pointer"
                >
                  Sign up
                </button>
              </>
            ) : (
              <div className="flex flex-col items-center gap-3 w-full">
                <div className="flex items-center gap-3 justify-center w-full bg-white border border-gray-200 py-3 px-3 rounded-lg">
                  <UserAvatar user={session.user} />
                  <span className="font-bold text-gray-800 text-sm truncate">
                    {session.user?.name || session.user?.email}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => signOut()}
                  className="w-full text-center bg-gray-100 text-gray-700 border border-gray-300 font-bold py-3 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-800 hover:text-red-600 transition-colors cursor-pointer"
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Global Ctrl+K Command Palette */}
      {isCmdOpen && (
        <div
          className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-sm flex items-start justify-center pt-16 sm:pt-24 px-4"
          onClick={() => setIsCmdOpen(false)}
        >
          <div
            className="w-full max-w-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-gray-200 dark:border-slate-700">
              <Search size={18} className="text-[#E5322D] shrink-0" />
              <input
                ref={cmdInputRef}
                type="text"
                value={cmdQuery}
                onChange={(e) => {
                  setCmdQuery(e.target.value);
                  setCmdIndex(0);
                }}
                onKeyDown={handleCmdKeyDown}
                placeholder="Jump to any of 32 PDF, OCR, or AI tools..."
                aria-label="Search tools"
                className="flex-1 bg-transparent outline-none text-sm text-gray-900 dark:text-white placeholder:text-gray-400"
              />
              <button
                type="button"
                onClick={() => setIsCmdOpen(false)}
                className="text-xs font-bold text-gray-400 hover:text-gray-600 px-1.5 py-0.5 border rounded cursor-pointer"
              >
                ESC
              </button>
            </div>

            <div className="max-h-[55vh] overflow-y-auto p-2">
              {cmdResults.length === 0 ? (
                <p className="text-center text-sm text-gray-500 py-8">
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
                          className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition cursor-pointer ${
                            active
                              ? 'bg-red-50 dark:bg-slate-800 text-[#E5322D]'
                              : 'hover:bg-gray-50 dark:hover:bg-slate-800/60 text-gray-800 dark:text-gray-200'
                          }`}
                        >
                          <span className="flex items-center gap-3 min-w-0">
                            <Icon size={18} className={`${tool.color} shrink-0`} />
                            <span className="font-semibold text-sm truncate">
                              {tool.label}
                            </span>
                          </span>
                          <span className="flex items-center gap-2 shrink-0">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                              {tool.category}
                            </span>
                            {active && <CornerDownLeft size={14} className="text-[#E5322D]" />}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="px-4 py-2 bg-gray-50 dark:bg-slate-800/80 border-t border-gray-200 dark:border-slate-700 flex items-center justify-between text-[11px] text-gray-500">
              <span>Use ↑↓ arrows and Enter to open</span>
              <span>32 Tools • MasterPdf</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

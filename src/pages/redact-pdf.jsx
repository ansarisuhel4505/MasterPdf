import React, { useState, useEffect, useRef, useCallback } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { upload } from '@vercel/blob/client';
import { marked } from 'marked';
import {
  UploadCloud,
  FileText,
  X,
  ShieldAlert,
  Sparkles,
  Search,
  Trash2,
  Download,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from 'lucide-react';

const Document = dynamic(
  () => import('react-pdf').then((mod) => mod.Document),
  { ssr: false }
);
const Page = dynamic(
  () => import('react-pdf').then((mod) => mod.Page),
  { ssr: false }
);

const PAGE_URL = 'https://pdftools.suhelansari.tech/redact-pdf';
const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024;

function sanitizeFileName(name = 'document.pdf') {
  const base = String(name).replace(/\.pdf$/i, '');
  const cleaned = base.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9._-]/g, '');
  return `${cleaned || 'document'}_Redacted.pdf`;
}

export default function RedactPdf() {
  const [workerReady, setWorkerReady] = useState(false);
  const [file, setFile] = useState(null);
  const [fileUrl, setFileUrl] = useState('');
  const [blobUrl, setBlobUrl] = useState('');

  const [pdfProxy, setPdfProxy] = useState(null);
  const [numPages, setNumPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageDims, setPageDims] = useState({ width: 600, height: 840 });

  const [searchTerm, setSearchTerm] = useState('');
  const [aiEntities, setAiEntities] = useState([]);
  const [aiNotesMarkdown, setAiNotesMarkdown] = useState('');
  const [isDetectingPii, setIsDetectingPii] = useState(false);

  // Boxes stored as normalized percentages: { id, page, xPct, yPct, wPct, hPct, label, source }
  const [boxes, setBoxes] = useState([]);
  const [selectedBoxId, setSelectedBoxId] = useState(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [draftBox, setDraftBox] = useState(null);

  const [isRedacting, setIsRedacting] = useState(false);
  const [resultUrl, setResultUrl] = useState('');
  const [resultName, setResultName] = useState('');
  const [toast, setToast] = useState(null);

  const canvasWrapRef = useRef(null);
  const toastTimerRef = useRef(null);
  const fileUrlRef = useRef('');

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3500);
  }, []);

  useEffect(() => {
    let active = true;
    import('react-pdf')
      .then(({ pdfjs }) => {
        if (!active) return;
        pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
        setWorkerReady(true);
      })
      .catch(() => {
        if (active) setWorkerReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    fileUrlRef.current = fileUrl;
  }, [fileUrl]);

  useEffect(() => {
    return () => {
      if (fileUrlRef.current) URL.revokeObjectURL(fileUrlRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const resetAll = (keepFile = false) => {
    setBoxes([]);
    setSelectedBoxId(null);
    setDraftBox(null);
    setAiEntities([]);
    setAiNotesMarkdown('');
    setResultUrl('');
    setResultName('');
    setCurrentPage(1);
    if (!keepFile) {
      if (fileUrl) URL.revokeObjectURL(fileUrl);
      setFile(null);
      setFileUrl('');
      setBlobUrl('');
      setPdfProxy(null);
      setNumPages(1);
    }
  };

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    e.target.value = '';
    if (!selected) return;

    const isPdf =
      selected.type === 'application/pdf' ||
      selected.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      showToast('Please upload a valid PDF file.', 'error');
      return;
    }
    if (selected.size > MAX_FILE_SIZE_BYTES) {
      showToast('File exceeds the 100 MB upload limit.', 'error');
      return;
    }

    resetAll(false);
    const localUrl = URL.createObjectURL(selected);
    setFile(selected);
    setFileUrl(localUrl);
    setResultName(sanitizeFileName(selected.name));
  };

  const onDocumentLoadSuccess = (pdf) => {
    setPdfProxy(pdf);
    setNumPages(pdf.numPages || 1);
    setCurrentPage(1);
  };

  const onPageLoadSuccess = (page) => {
    const vp = page.getViewport({ scale: 1 });
    setPageDims({ width: vp.width || 600, height: vp.height || 840 });
  };

  const ensureUploadedToBlob = async () => {
    if (blobUrl) return blobUrl;
    if (!file) throw new Error('No PDF selected.');
    const uploaded = await upload(file.name, file, {
      access: 'public',
      handleUploadUrl: '/api/upload',
    });
    setBlobUrl(uploaded.url);
    return uploaded.url;
  };

  const extractPdfText = async () => {
    if (!pdfProxy) return '';
    const pagesToScan = Math.min(pdfProxy.numPages || 1, 15);
    const parts = [];
    for (let p = 1; p <= pagesToScan; p += 1) {
      const page = await pdfProxy.getPage(p);
      const content = await page.getTextContent();
      const line = (content.items || [])
        .map((item) => item.str || '')
        .join(' ')
        .trim();
      if (line) parts.push(`[Page ${p}] ${line}`);
    }
    return parts.join('\n').slice(0, 12000);
  };

  const findTermBoxesOnPage = async (term) => {
    const needle = String(term || '').trim().toLowerCase();
    if (!pdfProxy || !needle) return [];

    const matches = [];
    const total = pdfProxy.numPages || 1;
    for (let p = 1; p <= total; p += 1) {
      const page = await pdfProxy.getPage(p);
      const vp = page.getViewport({ scale: 1 });
      const content = await page.getTextContent();

      for (const item of content.items || []) {
        const str = item.str || '';
        if (!str.toLowerCase().includes(needle)) continue;

        const tx = item.transform || [1, 0, 0, 1, 0, 0];
        const fontSize = Math.max(8, Math.hypot(tx[2], tx[3]) || item.height || 12);
        const x = tx[4] || 0;
        const baselineY = tx[5] || 0;
        const topY = vp.height - baselineY - fontSize * 0.85;
        const width = Math.max(24, item.width || needle.length * fontSize * 0.55);
        const height = Math.max(12, fontSize * 1.25);

        matches.push({
          id: `match-${p}-${Math.round(x)}-${Math.round(topY)}-${Math.random().toString(36).slice(2, 6)}`,
          page: p,
          xPct: Math.max(0, Math.min(95, (x / vp.width) * 100)),
          yPct: Math.max(0, Math.min(95, (topY / vp.height) * 100)),
          wPct: Math.max(3, Math.min(100, (width / vp.width) * 100)),
          hPct: Math.max(1.5, Math.min(20, (height / vp.height) * 100)),
          label: term.trim(),
          source: 'search',
        });
      }
    }
    return matches;
  };

  const handleSearchRedact = async (e) => {
    e.preventDefault();
    const term = searchTerm.trim();
    if (!term) return;
    const found = await findTermBoxesOnPage(term);
    if (found.length === 0) {
      showToast(`No text matches found for "${term}". Draw a box manually.`, 'error');
      return;
    }
    setBoxes((prev) => [...prev, ...found]);
    showToast(`Added ${found.length} redaction box(es) for "${term}".`);
  };

  const handleAiPiiDetect = async () => {
    if (!file || isDetectingPii) return;
    setIsDetectingPii(true);
    setAiNotesMarkdown('');
    try {
      const text = await extractPdfText();
      if (!text) {
        showToast('No selectable PDF text found. Draw boxes manually.', 'error');
        return;
      }

      const res = await fetch('/api/master-convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'ai-redact-detect', text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'AI detection failed.');

      const entities = Array.isArray(data?.entities) ? data.entities : [];
      setAiEntities(entities);

      if (entities.length === 0) {
        showToast('No sensitive PII entities detected.');
        return;
      }

      let added = 0;
      const newBoxes = [];
      for (const entity of entities.slice(0, 25)) {
        const found = await findTermBoxesOnPage(entity);
        added += found.length;
        newBoxes.push(...found);
      }

      if (newBoxes.length > 0) {
        setBoxes((prev) => [...prev, ...newBoxes]);
      }

      const summaryMd =
        `Detected **${entities.length}** potential PII item(s)` +
        (added > 0 ? ` and placed **${added}** box(es).` : '. Draw boxes manually if needed.');
      setAiNotesMarkdown(summaryMd);
      showToast(summaryMd.replace(/\*\*/g, ''));
    } catch (err) {
      showToast(err?.message || 'AI PII detection failed.', 'error');
    } finally {
      setIsDetectingPii(false);
    }
  };

  const getRelPoint = (e) => {
    const el = canvasWrapRef.current;
    if (!el) return { xPct: 0, yPct: 0 };
    const rect = el.getBoundingClientRect();
    const clientX = e.touches?.[0]?.clientX ?? e.clientX;
    const clientY = e.touches?.[0]?.clientY ?? e.clientY;
    const xPct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
    return { xPct, yPct };
  };

  const handlePointerDown = (e) => {
    if (!file || e.button === 2) return;
    const pt = getRelPoint(e);
    setSelectedBoxId(null);
    setIsDrawing(true);
    setDraftBox({
      id: `box-${Date.now()}`,
      page: currentPage,
      startXPct: pt.xPct,
      startYPct: pt.yPct,
      xPct: pt.xPct,
      yPct: pt.yPct,
      wPct: 0,
      hPct: 0,
      label: 'Manual Redaction',
      source: 'manual',
    });
  };

  const handlePointerMove = (e) => {
    if (!isDrawing || !draftBox) return;
    const pt = getRelPoint(e);
    const xPct = Math.min(draftBox.startXPct, pt.xPct);
    const yPct = Math.min(draftBox.startYPct, pt.yPct);
    const wPct = Math.abs(pt.xPct - draftBox.startXPct);
    const hPct = Math.abs(pt.yPct - draftBox.startYPct);
    setDraftBox((prev) => (prev ? { ...prev, xPct, yPct, wPct, hPct } : null));
  };

  const handlePointerUp = () => {
    if (!isDrawing || !draftBox) return;
    setIsDrawing(false);
    if (draftBox.wPct >= 1.2 && draftBox.hPct >= 0.8) {
      const { startXPct, startYPct, ...cleanBox } = draftBox;
      setBoxes((prev) => [...prev, cleanBox]);
      setSelectedBoxId(cleanBox.id);
    }
    setDraftBox(null);
  };

  const removeBox = (id) => {
    setBoxes((prev) => prev.filter((b) => b.id !== id));
    if (selectedBoxId === id) setSelectedBoxId(null);
  };

  const handleApplyRedaction = async () => {
    if (!file || boxes.length === 0 || isRedacting) return;
    setIsRedacting(true);
    setResultUrl('');

    try {
      const uploadedUrl = await ensureUploadedToBlob();
      const payloadBoxes = boxes.map((b) => ({
        page: b.page,
        pageIndex: b.page - 1,
        x: (b.xPct / 100) * pageDims.width,
        y: (b.yPct / 100) * pageDims.height,
        width: (b.wPct / 100) * pageDims.width,
        height: (b.hPct / 100) * pageDims.height,
        xPct: b.xPct,
        yPct: b.yPct,
        wPct: b.wPct,
        hPct: b.hPct,
      }));

      const res = await fetch('/api/master-convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'redact-pdf',
          fileUrl: uploadedUrl,
          boxes: payloadBoxes,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.downloadUrl) {
        throw new Error(data?.error || 'Failed to apply redactions.');
      }

      setResultUrl(data.downloadUrl);
      setResultName(sanitizeFileName(file.name));
      showToast('Redacted PDF generated successfully!');
    } catch (err) {
      showToast(err?.message || 'Redaction failed.', 'error');
    } finally {
      setIsRedacting(false);
    }
  };

  const pageBoxes = boxes.filter((b) => b.page === currentPage);

  return (
    <div className="min-h-screen flex flex-col font-sans bg-[#F5F5F7] text-gray-900">
      <Head>
        <title>Redact PDF Online — AI PII Detection & Masking | MasterPdf</title>
        <meta
          name="description"
          content="Detect sensitive personal information with AI and mask PDF regions before sharing. Runs on MasterPdf."
        />
        <link rel="canonical" href={PAGE_URL} />
      </Head>

      <Navbar />

      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 pt-24 pb-14">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 bg-red-100 text-[#E5322D] px-3.5 py-1 rounded-full text-xs font-bold mb-3">
            <ShieldAlert size={14} /> Document Privacy & Redaction
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-gray-900 mb-2">
            Redact PDF Document
          </h1>
          <p className="text-sm sm:text-base text-gray-600 max-w-2xl mx-auto">
            Draw blackout boxes over sensitive text, search keywords, or run AI PII detection
            before exporting.
          </p>
        </div>

        {!file ? (
          <div className="bg-white border-2 border-dashed border-gray-300 rounded-2xl p-12 text-center max-w-3xl mx-auto shadow-sm">
            <input
              id="redact-pdf-upload"
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleFileChange}
              className="hidden"
            />
            <label
              htmlFor="redact-pdf-upload"
              className="cursor-pointer inline-flex items-center gap-3 bg-[#E5322D] hover:bg-red-700 text-white font-bold px-8 py-4 rounded-xl shadow-lg transition"
            >
              <UploadCloud size={22} /> Select PDF to Redact
            </label>
            <p className="text-xs text-gray-500 mt-4">PDF only • Up to 100 MB</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Controls */}
            <aside className="lg:col-span-4 bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-5">
              <div className="flex items-start justify-between gap-3 border-b pb-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="text-[#E5322D] shrink-0" size={22} />
                  <div className="min-w-0">
                    <p className="text-sm font-bold truncate">{file.name}</p>
                    <p className="text-xs text-gray-500">
                      {(file.size / 1024 / 1024).toFixed(2)} MB • {numPages} page(s)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => resetAll(false)}
                  aria-label="Remove PDF"
                  className="text-gray-400 hover:text-red-600 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Search Term Redaction */}
              <form onSubmit={handleSearchRedact} className="space-y-2">
                <label className="block text-xs font-bold uppercase text-gray-500">
                  Find & Mask Text
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="e.g., phone, email, PAN"
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#E5322D]"
                  />
                  <button
                    type="submit"
                    className="bg-gray-900 hover:bg-black text-white px-3.5 py-2 rounded-lg text-sm font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Search size={15} /> Add
                  </button>
                </div>
              </form>

              {/* AI PII Detection */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleAiPiiDetect}
                  disabled={isDetectingPii}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 text-white font-bold py-2.5 px-4 rounded-xl text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isDetectingPii ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> Detecting PII...
                    </>
                  ) : (
                    <>
                      <Sparkles size={16} /> AI PII Auto-Detect
                    </>
                  )}
                </button>

                {aiNotesMarkdown && (
                  <div
                    className="text-xs bg-indigo-50 text-indigo-950 border border-indigo-200 rounded-lg p-3"
                    dangerouslySetInnerHTML={{ __html: marked.parse(aiNotesMarkdown) }}
                  />
                )}

                {aiEntities.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {aiEntities.map((ent, idx) => (
                      <span
                        key={`${ent}-${idx}`}
                        className="text-[11px] bg-gray-100 border border-gray-300 px-2 py-0.5 rounded-md font-medium"
                      >
                        {ent}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Boxes List */}
              <div className="border-t pt-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase text-gray-500">
                    Redaction Boxes ({boxes.length})
                  </span>
                  {boxes.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setBoxes([]);
                        setSelectedBoxId(null);
                      }}
                      className="text-xs font-bold text-red-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw size={12} /> Clear
                    </button>
                  )}
                </div>

                {boxes.length === 0 ? (
                  <p className="text-xs text-gray-500">
                    Drag directly on the PDF preview to draw blackout regions.
                  </p>
                ) : (
                  <ul className="max-h-44 overflow-y-auto space-y-1.5 text-xs">
                    {boxes.map((b) => (
                      <li
                        key={b.id}
                        className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border ${
                          selectedBoxId === b.id
                            ? 'border-[#E5322D] bg-red-50'
                            : 'border-gray-200 bg-gray-50'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setCurrentPage(b.page);
                            setSelectedBoxId(b.id);
                          }}
                          className="text-left truncate pr-2 font-medium cursor-pointer"
                        >
                          Pg {b.page} • {b.label}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeBox(b.id)}
                          aria-label="Delete box"
                          className="text-gray-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Apply Redaction */}
              <button
                type="button"
                onClick={handleApplyRedaction}
                disabled={isRedacting || boxes.length === 0}
                className="w-full bg-[#E5322D] hover:bg-red-700 disabled:bg-gray-400 text-white font-bold py-3 rounded-xl shadow transition inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {isRedacting ? (
                  <>
                    <Loader2 size={18} className="animate-spin" /> Applying Redaction...
                  </>
                ) : (
                  <>
                    <ShieldAlert size={18} /> Apply Redaction ({boxes.length})
                  </>
                )}
              </button>

              {resultUrl && (
                <div className="bg-green-50 border border-green-200 rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-green-800 font-bold text-sm">
                    <CheckCircle2 size={18} /> Redacted PDF Ready
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={resultUrl}
                      download={resultName}
                      className="flex-1 text-center bg-green-600 hover:bg-green-700 text-white text-xs font-bold py-2.5 px-3 rounded-lg inline-flex items-center justify-center gap-1.5"
                    >
                      <Download size={15} /> Download
                    </a>
                    <a
                      href={resultUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-white border border-green-300 text-green-800 text-xs font-bold py-2.5 px-3 rounded-lg inline-flex items-center gap-1"
                    >
                      <ExternalLink size={14} /> Preview
                    </a>
                  </div>
                </div>
              )}
            </aside>

            {/* Right Interactive Canvas */}
            <section className="lg:col-span-8 bg-white border border-gray-200 rounded-2xl p-4 sm:p-6 shadow-sm flex flex-col items-center">
              <div className="flex items-center justify-between w-full max-w-[640px] mb-4">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 border rounded-lg text-xs font-bold disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft size={16} /> Prev
                </button>
                <span className="text-xs font-bold text-gray-700">
                  Page {currentPage} of {numPages}
                </span>
                <button
                  type="button"
                  disabled={currentPage >= numPages}
                  onClick={() => setCurrentPage((p) => Math.min(numPages, p + 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 border rounded-lg text-xs font-bold disabled:opacity-40 cursor-pointer"
                >
                  Next <ChevronRight size={16} />
                </button>
              </div>

              <div
                ref={canvasWrapRef}
                onMouseDown={handlePointerDown}
                onMouseMove={handlePointerMove}
                onMouseUp={handlePointerUp}
                onMouseLeave={handlePointerUp}
                onTouchStart={handlePointerDown}
                onTouchMove={handlePointerMove}
                onTouchEnd={handlePointerUp}
                className="relative border border-gray-300 rounded-xl overflow-hidden bg-gray-100 select-none touch-none cursor-crosshair"
              >
                {workerReady && fileUrl && (
                  <Document
                    file={fileUrl}
                    onLoadSuccess={onDocumentLoadSuccess}
                    loading={<div className="p-12 text-sm text-gray-500">Loading PDF...</div>}
                  >
                    <Page
                      pageNumber={currentPage}
                      width={600}
                      onLoadSuccess={onPageLoadSuccess}
                      renderTextLayer={false}
                      renderAnnotationLayer={false}
                    />
                  </Document>
                )}

                {pageBoxes.map((b) => (
                  <div
                    key={b.id}
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      setSelectedBoxId(b.id);
                    }}
                    style={{
                      left: `${b.xPct}%`,
                      top: `${b.yPct}%`,
                      width: `${b.wPct}%`,
                      height: `${b.hPct}%`,
                    }}
                    className={`absolute bg-black/90 border ${
                      selectedBoxId === b.id ? 'border-red-400 ring-2 ring-red-400' : 'border-black'
                    }`}
                    title={`${b.label} (click to select)`}
                  />
                ))}

                {draftBox && draftBox.page === currentPage && (
                  <div
                    style={{
                      left: `${draftBox.xPct}%`,
                      top: `${draftBox.yPct}%`,
                      width: `${draftBox.wPct}%`,
                      height: `${draftBox.hPct}%`,
                    }}
                    className="absolute bg-black/60 border border-dashed border-red-400 pointer-events-none"
                  />
                )}
              </div>

              <p className="text-xs text-gray-500 mt-3 flex items-center gap-1.5">
                <AlertTriangle size={14} className="text-amber-600 shrink-0" />
                Review all boxes before exporting; permanent redaction masks are applied server-side.
              </p>
            </section>
          </div>
        )}
      </main>

      <Footer />

      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl text-white text-sm font-semibold shadow-lg ${
            toast.type === 'error' ? 'bg-red-600' : 'bg-green-600'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

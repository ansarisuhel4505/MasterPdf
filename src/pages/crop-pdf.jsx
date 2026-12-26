import React, { useState, useRef, useEffect, useCallback } from 'react';
import Head from 'next/head';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/router';
import ChainActions from '../components/ChainActions';
import { consumeChainFile } from '../lib/toolChain';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { PDFDocument } from 'pdf-lib';
import {
  UploadCloud,
  X,
  Crop,
  Scan,
  Download,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';

const Document = dynamic(
  () => import('react-pdf').then((mod) => mod.Document),
  { ssr: false }
);
const Page = dynamic(
  () => import('react-pdf').then((mod) => mod.Page),
  { ssr: false }
);

const PAGE_URL = 'https://pdftools.suhelansari.tech/crop-pdf';

function sanitizeBaseName(name = 'document.pdf') {
  const base = String(name).replace(/\.pdf$/i, '');
  const cleaned = base.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9._-]/g, '');
  return cleaned || 'document';
}

function parsePageRange(input, totalPages) {
  if (!input || !totalPages) return [];
  const pages = new Set();
  for (const part of String(input).split(',').map((s) => s.trim()).filter(Boolean)) {
    if (part.includes('-')) {
      const [a, b] = part.split('-').map((n) => parseInt(n.trim(), 10));
      if (Number.isInteger(a) && Number.isInteger(b)) {
        const start = Math.max(1, Math.min(a, b));
        const end = Math.min(totalPages, Math.max(a, b));
        for (let i = start; i <= end; i += 1) pages.add(i);
      }
    } else {
      const n = parseInt(part, 10);
      if (Number.isInteger(n) && n >= 1 && n <= totalPages) pages.add(n);
    }
  }
  return Array.from(pages).sort((a, b) => a - b);
}

const DEFAULT_CROP = { x: 5, y: 5, width: 90, height: 90 }; // percentages (0-100)

export default function CropPdf() {
  const router = useRouter();
useEffect(() => {
  if (!router.isReady || router.query.chain !== '1') return;
  consumeChainFile().then((handoff) => {
    if (handoff?.file) loadPdf(handoff.file);
  });
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [router.isReady, router.query.chain]);
  const [workerReady, setWorkerReady] = useState(false);
  const [file, setFile] = useState(null);
  const [fileUrl, setFileUrl] = useState('');
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [previewWidth, setPreviewWidth] = useState(480);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [isLoadError, setIsLoadError] = useState(false);

  // Crop box in percentage of visible page
  const [crop, setCrop] = useState(DEFAULT_CROP);
  const [applyScope, setApplyScope] = useState('all'); // 'all' | 'current' | 'custom'
  const [customRange, setCustomRange] = useState('');

  const [isCropping, setIsCropping] = useState(false);
  const [resultUrl, setResultUrl] = useState('');
  const [resultName, setResultName] = useState('');
  const [toast, setToast] = useState(null);

  const stageRef = useRef(null);
  const dragActionRef = useRef(null);
  const fileUrlRef = useRef('');
  const resultUrlRef = useRef('');
  const toastTimerRef = useRef(null);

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
        pdfjs.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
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
    const updateWidth = () => {
      if (typeof window === 'undefined') return;
      setPreviewWidth(Math.min(520, Math.max(260, window.innerWidth - 96)));
    };
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  useEffect(() => {
    fileUrlRef.current = fileUrl;
  }, [fileUrl]);

  useEffect(() => {
    resultUrlRef.current = resultUrl;
  }, [resultUrl]);

  useEffect(() => {
    return () => {
      if (fileUrlRef.current) URL.revokeObjectURL(fileUrlRef.current);
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const clearResult = useCallback(() => {
    if (resultUrlRef.current) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = '';
    }
    setResultUrl('');
    setResultName('');
  }, []);

  const loadPdf = (selected) => {
    if (!selected) return;
    const isPdf =
      selected.type === 'application/pdf' ||
      selected.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      showToast('Please upload a valid PDF file.', 'error');
      return;
    }

    if (fileUrlRef.current) URL.revokeObjectURL(fileUrlRef.current);
    clearResult();

    setFile(selected);
    setFileUrl(URL.createObjectURL(selected));
    setCurrentPage(1);
    setNumPages(0);
    setCrop(DEFAULT_CROP);
    setIsLoadError(false);
  };

  const handleFileChange = (e) => {
    loadPdf(e.target.files?.[0]);
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFile(false);
    loadPdf(e.dataTransfer?.files?.[0]);
  };

  const removeFile = () => {
    if (fileUrlRef.current) URL.revokeObjectURL(fileUrlRef.current);
    clearResult();
    setFile(null);
    setFileUrl('');
    setNumPages(0);
    setCurrentPage(1);
    setCrop(DEFAULT_CROP);
    setCustomRange('');
    setIsLoadError(false);
  };

  // Interactive crop box drag & corner resize
  const startCropDrag = (e, mode) => {
    e.preventDefault();
    e.stopPropagation();
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const clientX = e.touches?.[0]?.clientX ?? e.clientX;
    const clientY = e.touches?.[0]?.clientY ?? e.clientY;
    dragActionRef.current = {
      mode,
      startX: clientX,
      startY: clientY,
      rectW: rect.width,
      rectH: rect.height,
      orig: { ...crop },
    };
    clearResult();
  };

  useEffect(() => {
    const onMove = (e) => {
      const act = dragActionRef.current;
      if (!act) return;
      const clientX = e.touches?.[0]?.clientX ?? e.clientX;
      const clientY = e.touches?.[0]?.clientY ?? e.clientY;
      const dxPct = ((clientX - act.startX) / Math.max(1, act.rectW)) * 100;
      const dyPct = ((clientY - act.startY) / Math.max(1, act.rectH)) * 100;
      const minSize = 8;
      const { x, y, width, height } = act.orig;

      if (act.mode === 'move') {
        const nextX = Math.max(0, Math.min(100 - width, x + dxPct));
        const nextY = Math.max(0, Math.min(100 - height, y + dyPct));
        setCrop({ x: Number(nextX.toFixed(1)), y: Number(nextY.toFixed(1)), width, height });
        return;
      }

      let left = x;
      let top = y;
      let right = x + width;
      let bottom = y + height;

      if (act.mode.includes('w')) left = Math.max(0, Math.min(right - minSize, x + dxPct));
      if (act.mode.includes('e')) right = Math.min(100, Math.max(left + minSize, x + width + dxPct));
      if (act.mode.includes('n')) top = Math.max(0, Math.min(bottom - minSize, y + dyPct));
      if (act.mode.includes('s')) bottom = Math.min(100, Math.max(top + minSize, y + height + dyPct));

      setCrop({
        x: Number(left.toFixed(1)),
        y: Number(top.toFixed(1)),
        width: Number((right - left).toFixed(1)),
        height: Number((bottom - top).toFixed(1)),
      });
    };

    const onUp = () => {
      dragActionRef.current = null;
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onUp);
    };
  }, []);

  // Real canvas auto-trim margin detector
  const autoDetectMargins = () => {
    const canvas = stageRef.current?.querySelector('canvas');
    if (!canvas || !canvas.width || !canvas.height) {
      setCrop({ x: 8, y: 8, width: 84, height: 84 });
      showToast('Applied default margin trim.');
      return;
    }

    try {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const { width: cw, height: ch } = canvas;
      const data = ctx.getImageData(0, 0, cw, ch).data;

      let minX = cw;
      let minY = ch;
      let maxX = 0;
      let maxY = 0;
      const threshold = 242;

      for (let py = 0; py < ch; py += 2) {
        for (let px = 0; px < cw; px += 2) {
          const i = (py * cw + px) * 4;
          if (data[i + 3] > 20 && (data[i] < threshold || data[i + 1] < threshold || data[i + 2] < threshold)) {
            if (px < minX) minX = px;
            if (px > maxX) maxX = px;
            if (py < minY) minY = py;
            if (py > maxY) maxY = py;
          }
        }
      }

      if (maxX <= minX || maxY <= minY) {
        showToast('Page appears blank; adjust crop box manually.', 'error');
        return;
      }

      const pad = 2; // 2% breathing room
      const x = Math.max(0, (minX / cw) * 100 - pad);
      const y = Math.max(0, (minY / ch) * 100 - pad);
      const right = Math.min(100, (maxX / cw) * 100 + pad);
      const bottom = Math.min(100, (maxY / ch) * 100 + pad);

      setCrop({
        x: Number(x.toFixed(1)),
        y: Number(y.toFixed(1)),
        width: Number(Math.max(10, right - x).toFixed(1)),
        height: Number(Math.max(10, bottom - y).toFixed(1)),
      });
      clearResult();
      showToast('Auto-detected content margins!');
    } catch {
      setCrop({ x: 8, y: 8, width: 84, height: 84 });
      showToast('Applied balanced 8% margin trim.');
    }
  };

  const applyCrop = async () => {
    if (!file || isCropping) return;
    setIsCropping(true);
    clearResult();

    try {
      const arrayBuffer = await file.arrayBuffer();
      let pdfDoc;
      try {
        pdfDoc = await PDFDocument.load(arrayBuffer);
      } catch {
        throw new Error('Could not open PDF. It may be password-protected or corrupted.');
      }

      const pages = pdfDoc.getPages();
      const total = pages.length;

      let targetPages = [];
      if (applyScope === 'all') {
        targetPages = Array.from({ length: total }, (_, i) => i + 1);
      } else if (applyScope === 'current') {
        targetPages = [Math.min(total, Math.max(1, currentPage))];
      } else {
        targetPages = parsePageRange(customRange, total);
        if (targetPages.length === 0) {
          throw new Error(`Enter a valid page range between 1 and ${total} (e.g., 1-3, 5).`);
        }
      }

      for (const pageNum of targetPages) {
        const page = pages[pageNum - 1];
        if (!page) continue;
        const baseBox = page.getCropBox ? page.getCropBox() : { x: 0, y: 0, ...page.getSize() };

        const newX = baseBox.x + (crop.x / 100) * baseBox.width;
        const newW = Math.max(10, (crop.width / 100) * baseBox.width);
        const newH = Math.max(10, (crop.height / 100) * baseBox.height);
        // Convert top-left UI % to PDF bottom-left coordinate system
        const newY = baseBox.y + baseBox.height - ((crop.y + crop.height) / 100) * baseBox.height;

        page.setCropBox(newX, newY, newW, newH);
        page.setMediaBox(newX, newY, newW, newH);
      }

      const croppedBytes = await pdfDoc.save();
      const blob = new Blob([croppedBytes], { type: 'application/pdf' });
      const outUrl = URL.createObjectURL(blob);
      setResultUrl(outUrl);
      setResultName(`Cropped_${sanitizeBaseName(file.name)}.pdf`);
      showToast(`Cropped ${targetPages.length} page(s) successfully!`);
    } catch (err) {
      console.error('Crop PDF error:', err);
      showToast(err?.message || 'Failed to crop PDF.', 'error');
    } finally {
      setIsCropping(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col font-sans bg-[#F5F5F7] text-gray-900">
      <Head>
        <title>Crop PDF Pages Online Free | Trim PDF Margins | MasterPdf</title>
        <meta
          name="description"
          content="Crop PDF pages visually and trim unwanted white margins directly in your browser for free with MasterPdf. Supports single page, all pages, and custom page ranges."
        />
        <link rel="canonical" href={PAGE_URL} key="canonical" />
      </Head>

      <Navbar />

      <main className="flex-grow max-w-6xl w-full mx-auto px-4 sm:px-6 pt-24 pb-14">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-1.5 bg-red-100 text-[#E5322D] px-3.5 py-1 rounded-full text-xs font-bold mb-3">
            <Crop size={14} /> 100% Local Browser Cropping
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-gray-900 mb-2 tracking-tight">
            Crop PDF Pages
          </h1>
          <p className="text-sm sm:text-base text-gray-600 max-w-2xl mx-auto">
            Drag the crop box or auto-detect content margins to trim whitespace on one page or the entire PDF.
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5 sm:p-8">
          {!file ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingFile(true);
              }}
              onDragLeave={() => setIsDraggingFile(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-2xl py-16 px-6 text-center transition ${
                isDraggingFile ? 'border-[#E5322D] bg-red-50/40' : 'border-gray-300 bg-gray-50'
              }`}
            >
              <input
                type="file"
                id="crop-pdf-upload"
                accept=".pdf,application/pdf"
                onChange={handleFileChange}
                className="hidden"
              />
              <label
                htmlFor="crop-pdf-upload"
                className="cursor-pointer bg-[#E5322D] hover:bg-red-700 text-white text-lg font-bold py-4 px-10 rounded-xl inline-flex items-center gap-3 shadow-lg transition"
              >
                <UploadCloud size={24} /> Select PDF file
              </label>
              <p className="mt-4 text-gray-500 text-sm">
                or drag & drop a PDF here • Processed locally in your browser
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* LEFT: Visual Interactive Crop Stage */}
              <div className="lg:col-span-8 bg-gray-100 border border-gray-200 rounded-xl p-4 sm:p-6 flex flex-col items-center relative">
                <button
                  type="button"
                  onClick={removeFile}
                  aria-label="Remove PDF"
                  className="absolute top-3 right-3 z-30 bg-white border border-gray-200 shadow-sm rounded-full p-2 text-gray-500 hover:text-red-600 cursor-pointer"
                >
                  <X size={18} />
                </button>

                <p className="text-xs font-bold text-gray-600 mb-3 truncate max-w-[80%]">
                  {file.name}
                </p>

                {isLoadError ? (
                  <div className="p-10 text-center text-red-600 text-sm font-semibold">
                    Could not preview this PDF. It may be encrypted or corrupted.
                  </div>
                ) : (
                  <div
                    ref={stageRef}
                    className="relative inline-block shadow-lg bg-white select-none touch-none overflow-hidden border border-gray-300"
                  >
                    {workerReady && fileUrl && (
                      <Document
                        file={fileUrl}
                        onLoadSuccess={({ numPages: total }) => {
                          setNumPages(total);
                          setCurrentPage(1);
                        }}
                        onLoadError={() => setIsLoadError(true)}
                        loading={
                          <div className="p-14 flex items-center gap-2 text-sm text-gray-500">
                            <Loader2 size={18} className="animate-spin" /> Loading PDF...
                          </div>
                        }
                      >
                        <Page
                          pageNumber={currentPage}
                          width={previewWidth}
                          renderTextLayer={false}
                          renderAnnotationLayer={false}
                        />
                      </Document>
                    )}

                    {/* Dimmed outside mask + Draggable Crop Box */}
                    {numPages > 0 && (
                      <div
                        onMouseDown={(e) => startCropDrag(e, 'move')}
                        onTouchStart={(e) => startCropDrag(e, 'move')}
                        style={{
                          left: `${crop.x}%`,
                          top: `${crop.y}%`,
                          width: `${crop.width}%`,
                          height: `${crop.height}%`,
                          boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.45)',
                        }}
                        className="absolute z-20 border-2 border-[#E5322D] cursor-move"
                      >
                        {/* Rule-of-thirds grid lines */}
                        <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3 opacity-35">
                          <div className="border-r border-b border-white" />
                          <div className="border-r border-b border-white" />
                          <div className="border-b border-white" />
                          <div className="border-r border-b border-white" />
                          <div className="border-r border-b border-white" />
                          <div className="border-b border-white" />
                          <div className="border-r border-white" />
                          <div className="border-r border-white" />
                          <div />
                        </div>

                        {/* 4 Corner Resize Handles */}
                        {[
                          { pos: 'nw', cls: '-top-2 -left-2 cursor-nwse-resize' },
                          { pos: 'ne', cls: '-top-2 -right-2 cursor-nesw-resize' },
                          { pos: 'sw', cls: '-bottom-2 -left-2 cursor-nesw-resize' },
                          { pos: 'se', cls: '-bottom-2 -right-2 cursor-nwse-resize' },
                        ].map((h) => (
                          <div
                            key={h.pos}
                            onMouseDown={(e) => startCropDrag(e, h.pos)}
                            onTouchStart={(e) => startCropDrag(e, h.pos)}
                            className={`absolute w-4 h-4 bg-white border-2 border-[#E5322D] rounded-full shadow ${h.cls}`}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Page Navigation */}
                {numPages > 1 && (
                  <div className="mt-4 flex items-center gap-4">
                    <button
                      type="button"
                      disabled={currentPage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className="px-3 py-1.5 bg-white border rounded-lg text-xs font-bold disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ChevronLeft size={14} /> Prev
                    </button>
                    <span className="text-xs font-bold text-gray-700">
                      Page {currentPage} of {numPages}
                    </span>
                    <button
                      type="button"
                      disabled={currentPage >= numPages}
                      onClick={() => setCurrentPage((p) => Math.min(numPages, p + 1))}
                      className="px-3 py-1.5 bg-white border rounded-lg text-xs font-bold disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
                    >
                      Next <ChevronRight size={14} />
                    </button>
                  </div>
                )}
              </div>

              {/* RIGHT: Controls Sidebar */}
              <aside className="lg:col-span-4 space-y-5">
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 space-y-2.5">
                  <h2 className="text-sm font-bold text-blue-950 flex items-center gap-1.5">
                    <Scan size={16} className="text-blue-600" /> Smart Auto-Trim
                  </h2>
                  <p className="text-xs text-blue-800">
                    Scans the page preview and snaps the crop box tightly around actual content.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={autoDetectMargins}
                      className="flex-1 py-2 bg-white border border-blue-300 text-blue-700 font-bold text-xs rounded-lg hover:bg-blue-100 cursor-pointer"
                    >
                      Auto-Detect Margins
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCrop({ x: 0, y: 0, width: 100, height: 100 });
                        clearResult();
                      }}
                      title="Reset crop box"
                      className="px-3 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 cursor-pointer"
                    >
                      <RotateCcw size={14} />
                    </button>
                  </div>
                </div>

                {/* Quick Margin Presets */}
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-3">
                  <p className="text-xs font-bold uppercase text-gray-500">Quick Trim Presets</p>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    {[
                      { label: '5% Trim', m: 5 },
                      { label: '10% Trim', m: 10 },
                      { label: '15% Trim', m: 15 },
                    ].map((preset) => (
                      <button
                        key={preset.m}
                        type="button"
                        onClick={() => {
                          setCrop({
                            x: preset.m,
                            y: preset.m,
                            width: 100 - preset.m * 2,
                            height: 100 - preset.m * 2,
                          });
                          clearResult();
                        }}
                        className="py-2 bg-white border border-gray-200 rounded-lg font-bold hover:border-[#E5322D] cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <div className="text-[11px] text-gray-600 flex justify-between pt-1">
                    <span>X: {crop.x}% • Y: {crop.y}%</span>
                    <span>W: {crop.width}% • H: {crop.height}%</span>
                  </div>
                </div>

                {/* Apply Scope */}
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-2.5 text-xs">
                  <p className="font-bold uppercase text-gray-500">Apply Crop To</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: 'all', label: 'All Pages' },
                      { id: 'current', label: `Page ${currentPage}` },
                      { id: 'custom', label: 'Custom' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setApplyScope(opt.id);
                          clearResult();
                        }}
                        className={`py-2 rounded-lg font-bold border cursor-pointer ${
                          applyScope === opt.id
                            ? 'border-[#E5322D] bg-red-50 text-[#E5322D]'
                            : 'bg-white border-gray-200 text-gray-700'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  {applyScope === 'custom' && (
                    <input
                      type="text"
                      value={customRange}
                      onChange={(e) => {
                        setCustomRange(e.target.value);
                        clearResult();
                      }}
                      placeholder={`e.g. 1-3, 5 (max ${numPages || 1})`}
                      className="w-full p-2 border rounded-lg bg-white"
                    />
                  )}
                </div>

                <button
                  type="button"
                  onClick={applyCrop}
                  disabled={isCropping || !numPages}
                  className="w-full py-3.5 rounded-xl bg-[#E5322D] hover:bg-red-700 disabled:bg-gray-400 text-white font-bold text-sm shadow-md inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isCropping ? (
                    <>
                      <Loader2 size={18} className="animate-spin" /> Cropping PDF...
                    </>
                  ) : (
                    <>
                      <Crop size={18} /> Apply Crop
                    </>
                  )}
                </button>

                {resultUrl && (
                  <div className="bg-green-50 border border-green-200 rounded-xl p-4 space-y-3">
                    <div className="flex items-center gap-2 text-green-800 font-bold text-sm">
                      <CheckCircle2 size={18} /> Cropped PDF Ready!
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={resultUrl}
                        download={resultName}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 bg-green-600 hover:bg-green-700 text-white font-bold text-xs py-2.5 px-3 rounded-lg"
                      >
                        <Download size={15} /> Download
                      </a>
                      <a
                        href={resultUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1 bg-white border border-green-300 text-green-800 font-bold text-xs py-2.5 px-3 rounded-lg"
                      >
                        <ExternalLink size={14} /> Preview
                      </a>
                      <button
                        type="button"
                        onClick={removeFile}
                        className="inline-flex items-center justify-center gap-1 bg-gray-900 text-white font-bold text-xs py-2.5 px-3 rounded-lg cursor-pointer"
                      >
                        <RefreshCw size={13} /> New
                      </button>
                    </div>
                    <ChainActions
  fileUrl={resultUrl}
  fileName={resultName}
  currentTool="crop-pdf"
/>
                  </div>
                )}
              </aside>
            </div>
          )}
        </div>
      </main>

      <Footer />

      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg text-white text-sm font-semibold flex items-center gap-2 ${
            toast.type === 'error' ? 'bg-red-600' : 'bg-green-600'
          }`}
        >
          {toast.type === 'error' ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}

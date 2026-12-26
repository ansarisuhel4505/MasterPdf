import React, { useState, useRef, useEffect, useCallback } from 'react';
import Head from 'next/head';
import dynamic from 'next/dynamic';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { upload } from '@vercel/blob/client';
import { motion, AnimatePresence } from 'framer-motion';
import {
  UploadCloud,
  Download,
  FileText,
  Settings,
  CheckCircle,
  AlertTriangle,
  Loader2,
  Lock,
  Eye,
  Shield,
  Trash2,
  Cpu,
  Wrench,
  Sliders,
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

const PAGE_URL = 'https://pdftools.suhelansari.tech/repair-pdf';
const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB (aligned with /api/upload)

function sanitizeBaseName(name = 'document.pdf') {
  const withoutExt = String(name).replace(/\.pdf$/i, '');
  const cleaned = withoutExt
    .replace(/\s+/g, '_')
    .replace(/[^a-zA-Z0-9._-]/g, '');
  return cleaned || 'document';
}

function formatKb(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return 'N/A';
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function revokeIfBlob(url) {
  if (url && typeof url === 'string' && url.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export default function RepairPDF() {
  const [workerReady, setWorkerReady] = useState(false);
  const [files, setFiles] = useState([]);
  const [activeFileId, setActiveFileId] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState('original'); // 'original' | 'repaired'
  const [previewWidth, setPreviewWidth] = useState(450);
  const [isDragging, setIsDragging] = useState(false);

  const [options, setOptions] = useState({
    recoveryLevel: 'auto',
    aiCleanup: false,
    compress: false,
    watermark: {
      enabled: false,
      text: 'CONFIDENTIAL',
      color: '#ff0000',
      opacity: 30,
      fontSize: 60,
      rotation: -45,
    },
    encrypt: { enabled: false, password: '' },
    includeReport: true,
  });

  const [globalLoading, setGlobalLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const fileInputRef = useRef(null);
  const filesRef = useRef([]);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((msg, type = 'success') => {
    setToast({ msg, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3500);
  }, []);

  // Configure PDF.js worker strictly on the client
  useEffect(() => {
    let active = true;
    import('react-pdf')
      .then(({ pdfjs }) => {
        if (!active || !pdfjs?.GlobalWorkerOptions) return;
        pdfjs.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjs.version || '3.11.174'}/build/pdf.worker.min.mjs`;
        setWorkerReady(true);
      })
      .catch(() => {
        if (active) setWorkerReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Responsive PDF preview width for mobile & desktop
  useEffect(() => {
    const updateWidth = () => {
      if (typeof window === 'undefined') return;
      const w = Math.min(480, Math.max(240, window.innerWidth - 96));
      setPreviewWidth(w);
    };
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  useEffect(() => {
    filesRef.current = files;
  }, [files]);

  // Revoke all created blob URLs & timers on unmount
  useEffect(() => {
    return () => {
      filesRef.current.forEach((f) => revokeIfBlob(f.localUrl));
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const selectFile = (id) => {
    setActiveFileId(id);
    setCurrentPage(1);
    setNumPages(0);
    setViewMode('original');
  };

  const addFiles = (incomingList) => {
    const list = Array.from(incomingList || []);
    if (list.length === 0) return;

    const validPdfs = list.filter((f) => {
      const isPdf =
        f.type === 'application/pdf' ||
        f.name.toLowerCase().endsWith('.pdf');
      if (!isPdf) return false;
      if (f.size > MAX_FILE_SIZE_BYTES) {
        showToast(`${f.name} exceeds the 100 MB limit.`, 'error');
        return false;
      }
      return true;
    });

    if (validPdfs.length === 0) {
      showToast('Please select valid PDF files (.pdf, max 100 MB).', 'error');
      return;
    }

    const newFiles = validPdfs.map((file) => ({
      id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      file,
      name: file.name,
      localUrl: URL.createObjectURL(file),
      size: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
      status: 'pending',
      progress: 0,
      resultUrl: null,
      report: null,
      errorMsg: '',
    }));

    setFiles((prev) => [...prev, ...newFiles]);
    setActiveFileId((prev) => {
      if (!prev) {
        setCurrentPage(1);
        setNumPages(0);
        setViewMode('original');
        return newFiles[0].id;
      }
      return prev;
    });
  };

  const handleFileChange = (e) => {
    addFiles(e.target.files);
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    addFiles(e.dataTransfer?.files);
  };

  const removeFile = (id) => {
    setFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target) revokeIfBlob(target.localUrl);
      const filtered = prev.filter((f) => f.id !== id);
      if (activeFileId === id) {
        const nextId = filtered.length > 0 ? filtered[0].id : null;
        setActiveFileId(nextId);
        setCurrentPage(1);
        setNumPages(0);
        setViewMode('original');
      }
      return filtered;
    });
  };

  const clearAll = () => {
    files.forEach((f) => revokeIfBlob(f.localUrl));
    setFiles([]);
    setActiveFileId(null);
    setCurrentPage(1);
    setNumPages(0);
    setViewMode('original');
  };

  const activeFile = files.find((f) => f.id === activeFileId) || null;
  const activePreviewUrl =
    activeFile &&
    viewMode === 'repaired' &&
    activeFile.status === 'success' &&
    activeFile.resultUrl
      ? activeFile.resultUrl
      : activeFile?.localUrl || '';

  const showLiveOverlays = viewMode !== 'repaired';

  const handleRepairAll = async () => {
    if (globalLoading) return;

    const pendingFiles = files.filter((f) => f.status !== 'success');
    if (pendingFiles.length === 0) {
      showToast('No pending files to repair.', 'error');
      return;
    }

    if (options.watermark.enabled && !options.watermark.text.trim()) {
      showToast('Please enter watermark text or disable Apply Watermark.', 'error');
      return;
    }

    if (options.encrypt.enabled && !options.encrypt.password.trim()) {
      showToast('Please enter a password or disable Password Protect.', 'error');
      return;
    }

    setGlobalLoading(true);
    let successCount = 0;
    let failCount = 0;

    try {
      for (const fileObj of pendingFiles) {
        setFiles((prev) =>
          prev.map((f) =>
            f.id === fileObj.id
              ? { ...f, status: 'processing', progress: 15, errorMsg: '' }
              : f
          )
        );

        try {
          const safeName = `${sanitizeBaseName(fileObj.name)}.pdf`;
          const uploadedBlob = await upload(
            `repair_${Date.now()}_${safeName}`,
            fileObj.file,
            {
              access: 'public',
              handleUploadUrl: '/api/upload',
            }
          );

          setFiles((prev) =>
            prev.map((f) =>
              f.id === fileObj.id ? { ...f, progress: 50 } : f
            )
          );

          const payload = {
            action: 'repair-pdf',
            fileUrl: uploadedBlob.url,
            options: {
              recoveryLevel: options.recoveryLevel,
              aiCleanup: options.aiCleanup,
              applyTransform: {
                compress: options.compress,
                watermark: options.watermark.enabled
                  ? {
                      ...options.watermark,
                      text: options.watermark.text.trim(),
                      opacity: Number(options.watermark.opacity) || 30,
                      fontSize: Number(options.watermark.fontSize) || 60,
                      rotation: Number(options.watermark.rotation) || -45,
                    }
                  : null,
                encrypt: options.encrypt.enabled
                  ? { password: options.encrypt.password }
                  : null,
              },
              includeReport: options.includeReport,
            },
          };

          const response = await fetch('/api/master-convert', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });

          const data = await response.json().catch(() => ({}));

          if (response.ok && data?.downloadUrl) {
            successCount += 1;
            setFiles((prev) =>
              prev.map((f) =>
                f.id === fileObj.id
                  ? {
                      ...f,
                      status: 'success',
                      progress: 100,
                      resultUrl: data.downloadUrl,
                      report: data.report || null,
                      errorMsg: '',
                    }
                  : f
              )
            );
          } else {
            throw new Error(data?.error || 'Repair failed on server.');
          }
        } catch (err) {
          failCount += 1;
          console.error('Repair error:', err);
          const msg = err?.message || 'Repair failed.';
          setFiles((prev) =>
            prev.map((f) =>
              f.id === fileObj.id
                ? { ...f, status: 'error', progress: 0, errorMsg: msg }
                : f
            )
          );
        }
      }

      if (successCount > 0 && failCount === 0) {
        showToast(
          `Successfully repaired ${successCount} file(s)!`,
          'success'
        );
      } else if (successCount > 0 && failCount > 0) {
        showToast(
          `Repaired ${successCount} file(s); ${failCount} failed.`,
          'error'
        );
      } else {
        showToast(`Failed to repair ${failCount} file(s).`, 'error');
      }
    } finally {
      setGlobalLoading(false);
    }
  };

  const handleSaveReport = (fileObj) => {
    if (!fileObj?.report) return;
    const blob = new Blob([JSON.stringify(fileObj.report, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    downloadBlob(blob, `${sanitizeBaseName(fileObj.name)}_Report.json`);
  };

  return (
    <div className="min-h-screen flex flex-col font-sans bg-[#F5F5F7] text-gray-900">
      <Head>
        <title>Advanced PDF Repair Suite | MasterPdf</title>
        <meta
          name="description"
          content="Recover corrupted PDF structure, run AI metadata cleanup, and apply compression, watermarks, or password protection online with MasterPdf."
        />
        <meta name="robots" content="index, follow" />
        <meta property="og:title" content="Advanced PDF Repair Suite | MasterPdf" />
        <meta
          property="og:description"
          content="Deep structural PDF recovery with live preview and post-repair optimization."
        />
        <meta property="og:url" content={PAGE_URL} />
        <meta property="og:type" content="website" />
       <link rel="canonical" href={PAGE_URL} key="canonical" />
      </Head>

      <Navbar />

      <main className="flex-grow flex flex-col p-4 sm:p-6 mt-16 mb-10 max-w-7xl mx-auto w-full">
        <div className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold mb-2 flex items-center justify-center gap-3">
            <Wrench className="text-blue-600" size={34} /> PDF Repair Suite
          </h1>
          <p className="text-gray-600">
            Deep structural recovery, AI metadata cleanup, and post-repair transformations.
          </p>
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          {/* LEFT: SETTINGS & FILE LIST */}
          <div className="w-full lg:w-1/3 flex flex-col gap-6">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                if (!isDragging) setIsDragging(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setIsDragging(false);
              }}
              onDrop={handleDrop}
              className={`bg-white rounded-2xl shadow-sm border p-5 transition ${
                isDragging ? 'border-blue-500 bg-blue-50/40' : 'border-gray-200'
              }`}
            >
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full border-2 border-dashed border-blue-300 bg-blue-50 text-blue-700 font-bold py-4 rounded-xl flex items-center justify-center gap-2 hover:bg-blue-100 transition cursor-pointer"
              >
                <UploadCloud size={20} /> Select PDF Files
              </button>
              <p className="text-[11px] text-center text-gray-500 mt-2">
                or drag & drop damaged PDFs here (max 100 MB each)
              </p>
              <input
                type="file"
                multiple
                accept=".pdf,application/pdf"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
              />

              {files.length > 0 && (
                <>
                  <div className="mt-4 flex justify-between items-center text-xs text-gray-500 px-1">
                    <span className="font-semibold">{files.length} file(s) queued</span>
                    <button
                      type="button"
                      onClick={clearAll}
                      disabled={globalLoading}
                      className="text-red-500 hover:underline font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      Clear All
                    </button>
                  </div>
                  <div className="mt-2 space-y-2 max-h-60 overflow-y-auto pr-1">
                    {files.map((f) => (
                      <div
                        key={f.id}
                        onClick={() => selectFile(f.id)}
                        className={`p-3 border rounded-lg cursor-pointer transition flex items-center justify-between gap-2 ${
                          activeFileId === f.id
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-gray-200 hover:bg-gray-50'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText
                            size={16}
                            className={`shrink-0 ${
                              f.status === 'success'
                                ? 'text-green-600'
                                : f.status === 'error'
                                ? 'text-red-500'
                                : 'text-gray-500'
                            }`}
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-bold truncate">{f.name}</p>
                            <p className="text-[11px] text-gray-500">
                              {f.size}
                              {f.status === 'processing' ? ` • ${f.progress}%` : ''}
                              {f.status === 'error' ? ' • Failed' : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {f.status === 'processing' && (
                            <Loader2 size={14} className="animate-spin text-blue-500" />
                          )}
                          {f.status === 'success' && (
                            <CheckCircle size={14} className="text-green-600" />
                          )}
                          {f.status === 'error' && (
                            <AlertTriangle size={14} className="text-red-500" />
                          )}
                          <button
                            type="button"
                            disabled={globalLoading && f.status === 'processing'}
                            onClick={(e) => {
                              e.stopPropagation();
                              removeFile(f.id);
                            }}
                            aria-label={`Remove ${f.name}`}
                            className="text-gray-400 hover:text-red-500 disabled:opacity-40 cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5">
              <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
                <Settings size={18} /> Recovery Settings
              </h2>

              <div className="space-y-4 text-sm">
                <div>
                  <label className="font-semibold block mb-1">
                    Tiered Recovery Protocol
                  </label>
                  <select
                    value={options.recoveryLevel}
                    onChange={(e) =>
                      setOptions({ ...options, recoveryLevel: e.target.value })
                    }
                    className="w-full p-2 border rounded-lg bg-gray-50 outline-none"
                  >
                    <option value="auto">Auto (Smart Detect)</option>
                    <option value="quick">Tier 1 (XREF & Header Fix)</option>
                    <option value="balanced">Tier 2 (Structural Rebuild)</option>
                    <option value="deep">Tier 3 (Raw Text Scavenge)</option>
                  </select>
                </div>

                <label className="flex items-center gap-2 cursor-pointer font-semibold">
                  <input
                    type="checkbox"
                    checked={options.aiCleanup}
                    onChange={(e) =>
                      setOptions({ ...options, aiCleanup: e.target.checked })
                    }
                    className="w-4 h-4 accent-purple-600"
                  />
                  <Cpu size={16} className="text-purple-500" /> AI Metadata Cleanup
                </label>

                <hr className="my-2" />
                <h3 className="font-bold text-gray-700 flex items-center gap-2">
                  <Sliders size={16} /> Post-Repair Modifications
                </h3>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.compress}
                    onChange={(e) =>
                      setOptions({ ...options, compress: e.target.checked })
                    }
                    className="w-4 h-4 accent-blue-600"
                  />
                  Compress Output Size
                </label>

                <div className="p-3 bg-gray-50 border rounded-lg">
                  <label className="flex items-center gap-2 cursor-pointer font-semibold text-blue-600">
                    <input
                      type="checkbox"
                      checked={options.watermark.enabled}
                      onChange={(e) =>
                        setOptions({
                          ...options,
                          watermark: {
                            ...options.watermark,
                            enabled: e.target.checked,
                          },
                        })
                      }
                      className="w-4 h-4 accent-blue-600"
                    />
                    Apply Watermark
                  </label>

                  <AnimatePresence>
                    {options.watermark.enabled && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="space-y-3 mt-3 overflow-hidden"
                      >
                        <input
                          type="text"
                          value={options.watermark.text}
                          onChange={(e) =>
                            setOptions({
                              ...options,
                              watermark: {
                                ...options.watermark,
                                text: e.target.value,
                              },
                            })
                          }
                          className="w-full p-2 border rounded font-semibold bg-white outline-none"
                          placeholder="Watermark Text"
                        />

                        <div className="grid grid-cols-2 gap-3 text-xs">
                          <div>
                            <label className="block text-gray-500 mb-1">Color</label>
                            <input
                              type="color"
                              value={options.watermark.color}
                              onChange={(e) =>
                                setOptions({
                                  ...options,
                                  watermark: {
                                    ...options.watermark,
                                    color: e.target.value,
                                  },
                                })
                              }
                              className="w-full h-8 cursor-pointer rounded bg-white border"
                            />
                          </div>
                          <div>
                            <label className="block text-gray-500 mb-1">
                              Opacity: {options.watermark.opacity}%
                            </label>
                            <input
                              type="range"
                              min="10"
                              max="100"
                              value={options.watermark.opacity}
                              onChange={(e) =>
                                setOptions({
                                  ...options,
                                  watermark: {
                                    ...options.watermark,
                                    opacity: Number(e.target.value),
                                  },
                                })
                              }
                              className="w-full accent-blue-500"
                            />
                          </div>
                          <div className="col-span-2">
                            <label className="block text-gray-500 mb-1">
                              Text Size: {options.watermark.fontSize}px
                            </label>
                            <input
                              type="range"
                              min="20"
                              max="150"
                              value={options.watermark.fontSize}
                              onChange={(e) =>
                                setOptions({
                                  ...options,
                                  watermark: {
                                    ...options.watermark,
                                    fontSize: Number(e.target.value),
                                  },
                                })
                              }
                              className="w-full accent-blue-500"
                            />
                          </div>
                          <div className="col-span-2">
                            <label className="block text-gray-500 mb-1">
                              Rotation Angle: {options.watermark.rotation}°
                            </label>
                            <input
                              type="range"
                              min="-180"
                              max="180"
                              value={options.watermark.rotation}
                              onChange={(e) =>
                                setOptions({
                                  ...options,
                                  watermark: {
                                    ...options.watermark,
                                    rotation: Number(e.target.value),
                                  },
                                })
                              }
                              className="w-full accent-blue-500"
                            />
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div className="p-3 bg-gray-50 border rounded-lg">
                  <label className="flex items-center gap-2 cursor-pointer font-semibold">
                    <input
                      type="checkbox"
                      checked={options.encrypt.enabled}
                      onChange={(e) =>
                        setOptions({
                          ...options,
                          encrypt: {
                            ...options.encrypt,
                            enabled: e.target.checked,
                          },
                        })
                      }
                      className="w-4 h-4 accent-blue-600"
                    />
                    Password Protect
                  </label>
                  {options.encrypt.enabled && (
                    <input
                      type="password"
                      value={options.encrypt.password}
                      onChange={(e) =>
                        setOptions({
                          ...options,
                          encrypt: {
                            ...options.encrypt,
                            password: e.target.value,
                          },
                        })
                      }
                      className="w-full p-2 border rounded mt-2 bg-white outline-none"
                      placeholder="Enter secure password"
                    />
                  )}
                </div>

                <label className="flex items-center gap-2 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={options.includeReport}
                    onChange={(e) =>
                      setOptions({ ...options, includeReport: e.target.checked })
                    }
                    className="w-4 h-4 accent-blue-600"
                  />
                  Generate Recovery Report
                </label>
              </div>

              <button
                type="button"
                onClick={handleRepairAll}
                disabled={globalLoading || files.length === 0}
                className="w-full mt-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl flex items-center justify-center gap-2 disabled:bg-gray-400 transition shadow-lg cursor-pointer"
              >
                {globalLoading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" /> Processing...
                  </>
                ) : (
                  <>
                    <Shield size={18} /> Start Repair Engine
                  </>
                )}
              </button>
            </div>
          </div>

          {/* RIGHT: LIVE VIEWER & RESULTS */}
          <div className="w-full lg:w-2/3 flex flex-col gap-6">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4 sm:p-6 min-h-[600px] flex flex-col items-center justify-center relative overflow-hidden">
              {!activeFile ? (
                <div className="text-gray-400 flex flex-col items-center">
                  <Eye size={48} className="mb-2 opacity-50" />
                  <p>Select a PDF file to preview</p>
                </div>
              ) : (
                <div className="w-full h-full flex flex-col">
                  {/* Viewer Toolbar */}
                  <div className="flex flex-wrap justify-between items-center gap-2 bg-gray-100 p-2 rounded-lg mb-4">
                    <span className="font-bold text-sm truncate px-2 max-w-[260px]">
                      {activeFile.name}
                    </span>

                    <div className="flex items-center gap-2 flex-wrap">
                      {activeFile.status === 'success' && activeFile.resultUrl && (
                        <div className="flex bg-white border rounded-md p-0.5 text-xs font-bold">
                          <button
                            type="button"
                            onClick={() => {
                              setViewMode('original');
                              setCurrentPage(1);
                              setNumPages(0);
                            }}
                            className={`px-2 py-1 rounded cursor-pointer ${
                              viewMode === 'original'
                                ? 'bg-gray-900 text-white'
                                : 'text-gray-600'
                            }`}
                          >
                            Original
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setViewMode('repaired');
                              setCurrentPage(1);
                              setNumPages(0);
                            }}
                            className={`px-2 py-1 rounded cursor-pointer ${
                              viewMode === 'repaired'
                                ? 'bg-green-600 text-white'
                                : 'text-gray-600'
                            }`}
                          >
                            Repaired
                          </button>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        disabled={currentPage <= 1}
                        className="px-2 py-1 bg-white border rounded text-xs hover:bg-gray-50 disabled:opacity-40 cursor-pointer"
                      >
                        Prev
                      </button>
                      <span className="text-xs font-bold self-center">
                        {numPages ? `${currentPage} / ${numPages}` : '-'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setCurrentPage((p) =>
                            numPages ? Math.min(numPages, p + 1) : p
                          )
                        }
                        disabled={!numPages || currentPage >= numPages}
                        className="px-2 py-1 bg-white border rounded text-xs hover:bg-gray-50 disabled:opacity-40 cursor-pointer"
                      >
                        Next
                      </button>
                    </div>
                  </div>

                  {/* LIVE PDF RENDERER (overlays scoped strictly to page bounds) */}
                  <div className="flex-1 bg-gray-200 rounded-xl overflow-auto flex justify-center items-center p-4 border shadow-inner min-h-[450px]">
                    <div
                      className="relative shadow-2xl inline-block overflow-hidden"
                      style={{ backgroundColor: '#ffffff' }}
                    >
                      {showLiveOverlays && options.watermark.enabled && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20 overflow-hidden">
                          <span
                            className="font-bold select-none text-center leading-none whitespace-nowrap transition-all duration-75"
                            style={{
                              color: options.watermark.color,
                              opacity: Number(options.watermark.opacity) / 100,
                              fontSize: `${Number(options.watermark.fontSize)}px`,
                              transform: `rotate(${Number(options.watermark.rotation)}deg)`,
                              transformOrigin: 'center center',
                            }}
                          >
                            {options.watermark.text}
                          </span>
                        </div>
                      )}

                      {showLiveOverlays && options.encrypt.enabled && (
                        <div className="absolute inset-0 bg-black/45 backdrop-blur-[2px] flex flex-col items-center justify-center pointer-events-none z-30">
                          <Lock size={56} className="text-white opacity-90 mb-2" />
                          <span className="text-white text-xs sm:text-sm font-bold tracking-widest opacity-90">
                            ENCRYPTION ENABLED
                          </span>
                        </div>
                      )}

                      <div className="relative z-10 pointer-events-none">
                        {workerReady && activePreviewUrl && (
                          <Document
                            key={activePreviewUrl}
                            file={activePreviewUrl}
                            onLoadSuccess={({ numPages: total }) => {
                              setNumPages(total);
                              setCurrentPage((prev) =>
                                Math.min(Math.max(1, prev), total)
                              );
                            }}
                            loading={
                              <div className="p-12 flex flex-col items-center text-gray-500 text-xs">
                                <Loader2 size={28} className="animate-spin mb-2" />
                                Loading preview...
                              </div>
                            }
                            error={
                              <div className="p-8 max-w-xs text-center text-xs text-amber-800 bg-amber-50">
                                <AlertTriangle
                                  size={28}
                                  className="mx-auto mb-2 text-amber-600"
                                />
                                {viewMode === 'repaired'
                                  ? 'Preview could not render (the PDF may be password-protected). Use Download PDF below.'
                                  : 'This PDF appears corrupted and cannot be previewed yet. Click Start Repair Engine to attempt recovery.'}
                              </div>
                            }
                          >
                            <Page
                              pageNumber={currentPage}
                              renderTextLayer={false}
                              renderAnnotationLayer={false}
                              width={previewWidth}
                            />
                          </Document>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* ERROR PANEL */}
                  {activeFile.status === 'error' && (
                    <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2 text-xs text-red-700">
                        <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                        <div>
                          <p className="font-bold text-red-800">Repair Failed</p>
                          <p>{activeFile.errorMsg || 'Unable to recover this PDF.'}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleRepairAll}
                        disabled={globalLoading}
                        className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg inline-flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <RefreshCw size={12} /> Retry
                      </button>
                    </div>
                  )}

                  {/* RESULTS PANEL */}
                  <AnimatePresence>
                    {activeFile.status === 'success' && (
                      <motion.div
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 16 }}
                        className="mt-4 p-4 bg-green-50 border border-green-200 rounded-xl"
                      >
                        <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                          <div>
                            <h3 className="font-bold text-green-800 flex items-center gap-2">
                              <CheckCircle size={16} /> Repair Successful
                            </h3>
                            {activeFile.report && (
                              <div className="text-xs text-green-800 mt-2 grid grid-cols-2 gap-x-6 gap-y-1">
                                <p>
                                  Tier:{' '}
                                  <span className="font-bold">
                                    {activeFile.report.recoveryTier || 'auto'}
                                  </span>
                                </p>
                                <p>
                                  Health:{' '}
                                  <span className="font-bold">
                                    {Number.isFinite(activeFile.report.recoveryScore)
                                      ? `${activeFile.report.recoveryScore}%`
                                      : 'N/A'}
                                  </span>
                                </p>
                                <p>Original: {formatKb(activeFile.report.originalSize)}</p>
                                <p>Final: {formatKb(activeFile.report.finalSize)}</p>
                              </div>
                            )}
                          </div>

                          <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                            {activeFile.resultUrl && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next =
                                      viewMode === 'repaired' ? 'original' : 'repaired';
                                    setViewMode(next);
                                    setCurrentPage(1);
                                    setNumPages(0);
                                  }}
                                  className="px-3.5 py-2 bg-white border border-green-300 text-green-800 hover:bg-green-100 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                  <Eye size={14} />
                                  {viewMode === 'repaired'
                                    ? 'Show Original'
                                    : 'Preview Repaired'}
                                </button>
                                <a
                                  href={activeFile.resultUrl}
                                  download={`Repaired_${sanitizeBaseName(activeFile.name)}.pdf`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-2 shadow-md"
                                >
                                  <Download size={14} /> Download PDF
                                </a>
                                <a
                                  href={activeFile.resultUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-3 py-2 bg-white border border-green-300 text-green-800 hover:bg-green-100 text-xs font-bold rounded-lg flex items-center justify-center gap-1"
                                >
                                  <ExternalLink size={13} /> Open
                                </a>
                              </>
                            )}
                            {activeFile.report && options.includeReport && (
                              <button
                                type="button"
                                onClick={() => handleSaveReport(activeFile)}
                                className="px-3.5 py-2 bg-gray-200 text-gray-800 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 hover:bg-gray-300 cursor-pointer"
                              >
                                <FileText size={14} /> Save Log
                              </button>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />

      {toast && (
        <div
          className={`fixed bottom-4 right-4 px-4 py-3 rounded-xl shadow-2xl font-bold text-sm text-white z-50 ${
            toast.type === 'error' ? 'bg-red-500' : 'bg-green-600'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}

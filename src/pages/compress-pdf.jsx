import React, { useState, useEffect, useRef } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ChainActions from '../components/ChainActions';
import { consumeChainFile } from '../lib/toolChain';
import { upload } from '@vercel/blob/client';
import {
  UploadCloud,
  FileText,
  X,
  Settings,
  Sliders,
  PaintBucket,
  Lock,
  Unlock,
  Layers,
  Download,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';

const PAGE_URL = 'https://pdftools.suhelansari.tech/compress-pdf';
const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB (aligned with /api/upload)
const MAX_CANVAS_DIM = 10000;

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getSafeBaseName(fileName = 'document') {
  const withoutExt = String(fileName).replace(/\.[^/.]+$/, '');
  const cleaned = withoutExt
    .replace(/\s+/g, '_')
    .replace(/[^a-zA-Z0-9._-]/g, '');
  return cleaned || 'document';
}

function detectSupportedType(file) {
  if (!file) return '';
  const name = (file.name || '').toLowerCase();
  if (file.type === 'application/pdf' || name.endsWith('.pdf')) return 'pdf';
  if (
    file.type === 'image/jpeg' ||
    file.type === 'image/png' ||
    file.type === 'image/webp' ||
    /\.(jpe?g|png|webp)$/.test(name)
  ) {
    return 'image';
  }
  return '';
}

function revokeIfBlob(url) {
  if (url && typeof url === 'string' && url.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
}

export default function CompressPdf() {
  const router = useRouter();
  const [file, setFile] = useState(null);
  const [fileType, setFileType] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [imgDims, setImgDims] = useState({ width: 0, height: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [sizeWarning, setSizeWarning] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Result state (manual Download + Preview card)
  const [resultUrl, setResultUrl] = useState('');
  const [resultName, setResultName] = useState('');
  const [resultSize, setResultSize] = useState(null);

  // Common Settings
  const [quality, setQuality] = useState(60);
  const [colorMode, setColorMode] = useState('color');
  const [bgColor, setBgColor] = useState('#ffffff');

  // Image Specific Settings
  const [width, setWidth] = useState('');
  const [height, setHeight] = useState('');
  const [lockAspectRatio, setLockAspectRatio] = useState(true);
  const [fitToPage, setFitToPage] = useState(false);
  const [outputFormat, setOutputFormat] = useState('pdf');

  // PDF Specific Settings (sent to backend)
  const [removeMetadata, setRemoveMetadata] = useState(true);
  const [pageRange, setPageRange] = useState('');
  const [pdfBgColor, setPdfBgColor] = useState('#ffffff');

  const previewUrlRef = useRef('');
  const resultUrlRef = useRef('');

  useEffect(() => {
    previewUrlRef.current = previewUrl;
  }, [previewUrl]);

  useEffect(() => {
    resultUrlRef.current = resultUrl;
  }, [resultUrl]);

  useEffect(() => {
    return () => {
      revokeIfBlob(previewUrlRef.current);
      revokeIfBlob(resultUrlRef.current);
    };
  }, []);

  // Auto-load file handed off from another MasterPdf tool (?chain=1)
  useEffect(() => {
    if (!router.isReady || router.query.chain !== '1') return;
    consumeChainFile().then((handoff) => {
      if (handoff?.file) {
        loadSelectedFile(handoff.file);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router.isReady, router.query.chain]);

  const clearResult = () => {
    revokeIfBlob(resultUrlRef.current);
    setResultUrl('');
    setResultName('');
    setResultSize(null);
  };

  const resetAll = () => {
    revokeIfBlob(previewUrlRef.current);
    clearResult();
    setFile(null);
    setFileType('');
    setPreviewUrl('');
    setImgDims({ width: 0, height: 0 });
    setWidth('');
    setHeight('');
    setErrorMsg('');
    setIsProcessing(false);
    setShowAdvanced(false);
  };

  const loadSelectedFile = (selectedFile) => {
    if (!selectedFile) return;
    setErrorMsg('');

    const detected = detectSupportedType(selectedFile);
    if (!detected) {
      setErrorMsg('Please upload a valid PDF or Image (JPG, PNG, WebP) file.');
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE_BYTES) {
      setErrorMsg('File exceeds the 100 MB limit.');
      return;
    }

    revokeIfBlob(previewUrlRef.current);
    clearResult();

    const nextPreview = URL.createObjectURL(selectedFile);
    setFile(selectedFile);
    setFileType(detected);
    setPreviewUrl(nextPreview);
    setImgDims({ width: 0, height: 0 });
    setWidth('');
    setHeight('');
    setShowAdvanced(false);
    setOutputFormat(detected === 'pdf' ? 'pdf' : 'jpg');
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0];
    e.target.value = '';
    loadSelectedFile(selectedFile);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const dropped = e.dataTransfer?.files?.[0];
    loadSelectedFile(dropped);
  };

  const handleQualityChange = (val) => {
    const next = Math.min(100, Math.max(10, Number(val) || 60));
    setQuality(next);
    setSizeWarning(next < 30);
    clearResult();
  };

  const handleWidthChange = (raw) => {
    setWidth(raw);
    clearResult();
    if (!lockAspectRatio || !imgDims.width || !imgDims.height) return;
    if (!raw) {
      setHeight('');
      return;
    }
    const numW = parseInt(raw, 10);
    if (Number.isFinite(numW) && numW > 0) {
      const clampedW = Math.min(MAX_CANVAS_DIM, numW);
      setHeight(String(Math.max(1, Math.round((imgDims.height / imgDims.width) * clampedW))));
    }
  };

  const handleHeightChange = (raw) => {
    setHeight(raw);
    clearResult();
    if (!lockAspectRatio || !imgDims.width || !imgDims.height) return;
    if (!raw) {
      setWidth('');
      return;
    }
    const numH = parseInt(raw, 10);
    if (Number.isFinite(numH) && numH > 0) {
      const clampedH = Math.min(MAX_CANVAS_DIM, numH);
      setWidth(String(Math.max(1, Math.round((imgDims.width / imgDims.height) * clampedH))));
    }
  };

  const canvasToBlob = (canvas, mimeType, qualityRatio) =>
    new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Could not encode processed image.'));
        },
        mimeType,
        qualityRatio
      );
    });

  const processFile = async () => {
    if (!file || isProcessing) return;
    setIsProcessing(true);
    setErrorMsg('');
    clearResult();

    try {
      const safeBase = getSafeBaseName(file.name);

      // 1. PDF Compression (via backend)
      if (fileType === 'pdf') {
        const uploaded = await upload(file.name, file, {
          access: 'public',
          handleUploadUrl: '/api/upload',
        });

        const response = await fetch('/api/master-convert', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'compress-pdf',
            fileUrl: uploaded.url,
            quality: Number(quality),
            removeMetadata,
            pageRange: pageRange.trim(),
            colorMode,
            pdfBgColor,
          }),
        });

        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data?.downloadUrl) {
          throw new Error(data?.error || 'PDF compression failed. Please try again.');
        }

        setResultUrl(data.downloadUrl);
        setResultName(`MasterPdf_Compressed_${safeBase}.pdf`);
        setResultSize(Number.isFinite(data?.compressedSize) ? data.compressedSize : null);
      }

      // 2. Image Resize & Compression (100% client-side)
      else if (fileType === 'image') {
        const img = new window.Image();
        img.src = previewUrl;
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = () => reject(new Error('Could not decode the selected image.'));
        });

        const natW = img.naturalWidth || img.width;
        const natH = img.naturalHeight || img.height;
        if (!natW || !natH) {
          throw new Error('Image dimensions could not be determined.');
        }

        let targetWidth = parseInt(width, 10) > 0 ? parseInt(width, 10) : natW;
        let targetHeight = parseInt(height, 10) > 0 ? parseInt(height, 10) : natH;

        if (fitToPage) {
          const maxW = 792;
          const maxH = 1122;
          const scale = Math.min(maxW / natW, maxH / natH);
          targetWidth = Math.max(1, Math.floor(natW * scale));
          targetHeight = Math.max(1, Math.floor(natH * scale));
        } else if (lockAspectRatio && (width || height)) {
          if (width && !height) {
            targetHeight = Math.max(1, Math.floor((natH / natW) * targetWidth));
          } else if (height && !width) {
            targetWidth = Math.max(1, Math.floor((natW / natH) * targetHeight));
          }
        }

        targetWidth = Math.min(MAX_CANVAS_DIM, Math.max(1, targetWidth));
        targetHeight = Math.min(MAX_CANVAS_DIM, Math.max(1, targetHeight));

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          throw new Error('Canvas context is not available in this browser.');
        }

        ctx.fillStyle = bgColor || '#ffffff';
        ctx.fillRect(0, 0, targetWidth, targetHeight);
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        if (colorMode === 'grayscale') {
          try {
            const imageData = ctx.getImageData(0, 0, targetWidth, targetHeight);
            const pixels = imageData.data;
            for (let i = 0; i < pixels.length; i += 4) {
              const lum = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
              pixels[i] = lum;
              pixels[i + 1] = lum;
              pixels[i + 2] = lum;
            }
            ctx.putImageData(imageData, 0, 0);
          } catch {
            // Continue with color canvas if pixel read is restricted
          }
        }

        let finalBlob;
        let outExt = outputFormat;

        if (outputFormat === 'jpg') {
          finalBlob = await canvasToBlob(canvas, 'image/jpeg', quality / 100);
        } else if (outputFormat === 'png') {
          finalBlob = await canvasToBlob(canvas, 'image/png', 1);
        } else if (outputFormat === 'webp') {
          finalBlob = await canvasToBlob(canvas, 'image/webp', quality / 100);
        } else {
          // Real local Image -> PDF export using pdf-lib
          const { PDFDocument } = await import('pdf-lib');
          const jpgBlob = await canvasToBlob(canvas, 'image/jpeg', quality / 100);
          const jpgBytes = await jpgBlob.arrayBuffer();

          const pdfDoc = await PDFDocument.create();
          const embeddedImg = await pdfDoc.embedJpg(jpgBytes);

          if (fitToPage) {
            const isLandscape = targetWidth > targetHeight;
            const pageW = isLandscape ? 841.89 : 595.28;
            const pageH = isLandscape ? 595.28 : 841.89;
            const scale = Math.min(pageW / targetWidth, pageH / targetHeight);
            const drawW = targetWidth * scale;
            const drawH = targetHeight * scale;
            const page = pdfDoc.addPage([pageW, pageH]);
            page.drawImage(embeddedImg, {
              x: (pageW - drawW) / 2,
              y: (pageH - drawH) / 2,
              width: drawW,
              height: drawH,
            });
          } else {
            const page = pdfDoc.addPage([targetWidth, targetHeight]);
            page.drawImage(embeddedImg, {
              x: 0,
              y: 0,
              width: targetWidth,
              height: targetHeight,
            });
          }

          const pdfBytes = await pdfDoc.save();
          finalBlob = new Blob([pdfBytes], { type: 'application/pdf' });
          outExt = 'pdf';
        }

        const outUrl = URL.createObjectURL(finalBlob);
        setResultUrl(outUrl);
        setResultName(`Resized_${safeBase}.${outExt}`);
        setResultSize(finalBlob.size);
      }
    } catch (error) {
      console.error('Compress/Resize Error:', error);
      setErrorMsg(error?.message || 'Processing failed. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const sizeSavedPct =
    file && resultSize && file.size > 0
      ? Math.round(((file.size - resultSize) / file.size) * 100)
      : null;

  return (
    <div className="min-h-screen flex flex-col font-sans bg-[#F5F5F7]">
      <Head>
        <title>Compress PDF Size Online Free | MasterPdf</title>
        <meta
          name="description"
          content="Reduce PDF file size or resize and compress JPG, PNG, and WebP images online for free with MasterPdf."
        />
        <meta
          name="keywords"
          content="compress pdf, reduce pdf size, optimize pdf, resize image, free pdf compressor, masterpdf"
        />
        <meta name="robots" content="index, follow" />
        <meta property="og:title" content="Compress PDF Size Online Free | MasterPdf" />
        <meta
          property="og:description"
          content="Reduce PDF file size or resize photos with custom quality, grayscale, and background color."
        />
        <meta property="og:url" content={PAGE_URL} />
        <meta property="og:type" content="website" />
        <link rel="canonical" href={PAGE_URL} key="canonical" />
      </Head>

      <Navbar />

      <main className="flex-grow flex flex-col items-center p-4 sm:p-6 mt-16 mb-10">
        <div className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-3 tracking-tight">
            Compress & Resize PDF / Photo
          </h1>
          <p className="text-base sm:text-lg text-gray-600 max-w-3xl mx-auto">
            Reduce PDF file size or resize and optimize photos with custom quality and background color.
          </p>
        </div>

        <div className="w-full max-w-6xl bg-white rounded-2xl shadow-sm border border-gray-200 flex flex-col overflow-hidden">
          {!file ? (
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
              className={`min-h-[420px] flex flex-col items-center justify-center p-8 sm:p-10 transition-colors ${
                isDragging ? 'bg-red-50' : 'bg-gray-50/50'
              }`}
            >
              <input
                type="file"
                id="file-upload"
                accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
              <label
                htmlFor="file-upload"
                className="cursor-pointer bg-[#E5322D] hover:bg-red-700 text-white text-lg sm:text-xl font-bold py-5 px-10 rounded-xl inline-flex items-center gap-3 transition shadow-lg border-4 border-dashed border-red-200/50"
              >
                <UploadCloud size={26} /> Select PDF / Photo
              </label>
              <p className="mt-4 text-gray-500 text-sm">
                or drag & drop here • Supports .pdf, .jpg, .png, .webp (max 100 MB)
              </p>

              {errorMsg && (
                <div className="mt-5 max-w-md flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">
                  <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col md:flex-row h-full relative p-5 sm:p-6 gap-6 sm:gap-8">
              {/* Left Preview */}
              <div className="w-full md:w-1/2 flex flex-col items-center justify-center bg-gray-50 border border-gray-200 rounded-xl p-6 min-h-[360px] relative">
                <button
                  type="button"
                  onClick={resetAll}
                  aria-label="Remove file"
                  className="absolute top-4 right-4 bg-white border border-gray-200 text-gray-500 hover:text-red-500 rounded-full p-2 shadow-sm transition z-20 cursor-pointer"
                >
                  <X size={20} />
                </button>

                <div className="w-full flex flex-col items-center justify-center h-full gap-4">
                  {fileType === 'pdf' ? (
                    <FileText size={76} className="text-[#E5322D]" />
                  ) : (
                    previewUrl && (
                      <img
                        src={previewUrl}
                        alt="Selected preview"
                        onLoad={(e) => {
                          setImgDims({
                            width: e.currentTarget.naturalWidth,
                            height: e.currentTarget.naturalHeight,
                          });
                        }}
                        className="max-h-[260px] max-w-full object-contain rounded shadow-sm border border-gray-200 bg-white"
                      />
                    )
                  )}

                  <p className="text-sm font-bold text-gray-800 text-center break-words w-full px-4">
                    {file.name}
                  </p>
                  <p className="text-xs text-gray-600 bg-white px-3 py-1 border rounded-full">
                    {formatBytes(file.size)}
                    {fileType === 'image' && imgDims.width > 0 && (
                      <span className="ml-2 text-gray-500">
                        • {imgDims.width} × {imgDims.height} px
                      </span>
                    )}
                    <span className="ml-2 font-semibold text-[#E5322D] uppercase">
                      {fileType}
                    </span>
                  </p>
                </div>
              </div>

              {/* Right Settings */}
              <div className="w-full md:w-1/2 flex flex-col justify-between">
                <div>
                  <h2 className="text-xl font-bold text-gray-900 mb-4 border-b pb-2 flex items-center gap-2">
                    <Sliders size={20} className="text-[#E5322D]" /> Compression & Optimization
                  </h2>

                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between">
                        <label
                          htmlFor="quality-range"
                          className="block text-sm font-semibold text-gray-800 mb-2"
                        >
                          Quality (%)
                        </label>
                        <span className="text-sm font-bold text-[#E5322D]">{quality}%</span>
                      </div>
                      <input
                        id="quality-range"
                        type="range"
                        min="10"
                        max="100"
                        value={quality}
                        onChange={(e) => handleQualityChange(e.target.value)}
                        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[#E5322D]"
                      />
                      {fileType === 'image' && outputFormat === 'png' && (
                        <p className="mt-1.5 text-xs text-gray-500">
                          PNG is lossless, so the quality slider does not reduce PNG size. Choose JPG, WebP, or PDF for smaller files.
                        </p>
                      )}
                      {sizeWarning && (
                        <div className="mt-2 flex items-start gap-2 text-xs text-orange-700 font-semibold bg-orange-50 border border-orange-200 p-2 rounded-md">
                          <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                          <span>
                            Quality below 30% reduces file size heavily, but images or text may look blurry or pixelated.
                          </span>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowAdvanced((prev) => !prev)}
                      className="w-full bg-gray-50 border border-gray-300 hover:bg-gray-100 text-gray-800 font-bold py-2 rounded-lg transition flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Settings size={16} /> {showAdvanced ? 'Hide' : 'Show'} Advanced Settings
                    </button>

                    {showAdvanced && (
                      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-3">
                        <div>
                          <label className="block text-sm font-semibold text-gray-800 mb-1">
                            Color Mode
                          </label>
                          <select
                            value={colorMode}
                            onChange={(e) => {
                              setColorMode(e.target.value);
                              clearResult();
                            }}
                            className="w-full bg-white border border-gray-300 text-gray-800 rounded-md p-2 text-sm focus:ring-2 focus:ring-[#E5322D] outline-none"
                          >
                            <option value="color">Full Color</option>
                            <option value="grayscale">Grayscale (B&W)</option>
                          </select>
                        </div>

                        {fileType === 'image' && (
                          <div className="pt-3 border-t border-gray-200 space-y-3">
                            <div className="flex flex-wrap items-center gap-3">
                              <div className="flex items-center gap-2">
                                <label className="text-sm font-semibold text-gray-800">
                                  Width (px)
                                </label>
                                <input
                                  type="number"
                                  min="1"
                                  max={MAX_CANVAS_DIM}
                                  disabled={fitToPage}
                                  value={width}
                                  onChange={(e) => handleWidthChange(e.target.value)}
                                  placeholder="Auto"
                                  className="w-24 bg-white border border-gray-300 disabled:bg-gray-100 text-gray-800 rounded-md p-1.5 text-sm outline-none"
                                />
                              </div>
                              <div className="flex items-center gap-2">
                                <label className="text-sm font-semibold text-gray-800">
                                  Height (px)
                                </label>
                                <input
                                  type="number"
                                  min="1"
                                  max={MAX_CANVAS_DIM}
                                  disabled={fitToPage}
                                  value={height}
                                  onChange={(e) => handleHeightChange(e.target.value)}
                                  placeholder="Auto"
                                  className="w-24 bg-white border border-gray-300 disabled:bg-gray-100 text-gray-800 rounded-md p-1.5 text-sm outline-none"
                                />
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-4 text-sm font-medium text-gray-800">
                              <label className="flex items-center gap-2 cursor-pointer hover:text-[#E5322D]">
                                <input
                                  type="checkbox"
                                  checked={lockAspectRatio}
                                  onChange={(e) => setLockAspectRatio(e.target.checked)}
                                  className="accent-[#E5322D] w-4 h-4"
                                />
                                {lockAspectRatio ? (
                                  <Lock size={16} className="text-[#E5322D]" />
                                ) : (
                                  <Unlock size={16} className="text-gray-600" />
                                )}
                                Lock Ratio
                              </label>
                              <label className="flex items-center gap-2 cursor-pointer hover:text-[#E5322D]">
                                <input
                                  type="checkbox"
                                  checked={fitToPage}
                                  onChange={(e) => {
                                    setFitToPage(e.target.checked);
                                    clearResult();
                                  }}
                                  className="accent-[#E5322D] w-4 h-4"
                                />
                                <Layers size={16} className={fitToPage ? 'text-[#E5322D]' : 'text-gray-600'} />
                                Fit to A4
                              </label>
                              <label className="flex items-center gap-2 cursor-pointer">
                                <PaintBucket size={16} className="text-gray-600" />
                                <span>BG Color</span>
                                <input
                                  type="color"
                                  value={bgColor}
                                  onChange={(e) => {
                                    setBgColor(e.target.value);
                                    clearResult();
                                  }}
                                  className="w-6 h-6 border border-gray-300 p-0 rounded cursor-pointer bg-white"
                                />
                              </label>
                            </div>

                            <div>
                              <label className="block text-sm font-semibold text-gray-800 mb-1">
                                Output Format
                              </label>
                              <select
                                value={outputFormat}
                                onChange={(e) => {
                                  setOutputFormat(e.target.value);
                                  clearResult();
                                }}
                                className="w-full bg-white border border-gray-300 text-gray-800 rounded-md p-2 text-sm outline-none"
                              >
                                <option value="pdf">PDF (Local Browser Export)</option>
                                <option value="jpg">JPG Image</option>
                                <option value="webp">WebP Image</option>
                                <option value="png">PNG Image (Lossless)</option>
                              </select>
                            </div>
                          </div>
                        )}

                        {fileType === 'pdf' && (
                          <div className="pt-3 border-t border-gray-200 space-y-3">
                            <label className="flex items-center gap-2 text-sm font-medium text-gray-800 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={removeMetadata}
                                onChange={(e) => setRemoveMetadata(e.target.checked)}
                                className="accent-[#E5322D] w-4 h-4"
                              />
                              Remove Metadata (Author/Date)
                            </label>
                            <div>
                              <label className="block text-sm font-medium text-gray-800 mb-1">
                                Page Range (Optional)
                              </label>
                              <input
                                type="text"
                                value={pageRange}
                                onChange={(e) => setPageRange(e.target.value)}
                                placeholder="e.g. 1-10 or 2,5,7"
                                className="w-full bg-white border border-gray-300 text-gray-800 rounded-md p-2 text-sm outline-none"
                              />
                            </div>
                            <label className="flex items-center gap-2 text-sm font-medium text-gray-800 cursor-pointer">
                              <PaintBucket size={16} className="text-gray-600" />
                              <span>PDF Background Color</span>
                              <input
                                type="color"
                                value={pdfBgColor}
                                onChange={(e) => setPdfBgColor(e.target.value)}
                                className="w-6 h-6 border border-gray-300 p-0 rounded cursor-pointer bg-white ml-1"
                              />
                            </label>
                            <p className="text-xs text-gray-500">
                              If the background is dark, black text may become hard to read unless Grayscale is enabled.
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {errorMsg && (
                  <div className="mt-4 flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm px-3 py-2.5 rounded-xl">
                    <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* Action Button */}
                <div className="mt-5">
                  <button
                    type="button"
                    onClick={processFile}
                    disabled={isProcessing}
                    className="w-full flex items-center justify-center gap-3 px-8 py-4 rounded-xl text-white font-bold text-lg transition shadow-md bg-[#E5322D] hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isProcessing ? (
                      <>
                        <Settings className="animate-spin" size={22} /> Processing...
                      </>
                    ) : (
                      <>
                        {fileType === 'image' ? 'Resize & Export' : 'Compress PDF'}{' '}
                        <Download size={22} />
                      </>
                    )}
                  </button>
                </div>

                {/* Result Card (manual download + preview, no forced auto-download) */}
                {resultUrl && (
                  <div className="mt-4 bg-green-50 border border-green-200 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="flex items-center gap-2 text-green-800 font-bold text-sm">
                        <CheckCircle2 size={18} /> Ready!
                      </span>
                      {resultSize !== null && (
                        <span className="text-xs font-bold text-green-900 bg-white border border-green-200 px-2.5 py-1 rounded-full">
                          {formatBytes(file.size)} → {formatBytes(resultSize)}
                          {sizeSavedPct !== null &&
                            (sizeSavedPct > 0
                              ? ` (${sizeSavedPct}% smaller)`
                              : ` (+${Math.abs(sizeSavedPct)}%)`)}
                        </span>
                      )}
                    </div>

                    {fileType === 'image' && outputFormat !== 'pdf' && (
                      <div className="flex justify-center bg-white border border-green-200 rounded-lg p-2">
                        <img
                          src={resultUrl}
                          alt="Compressed output preview"
                          className="max-h-40 object-contain rounded"
                        />
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2">
                      <a
                        href={resultUrl}
                        download={resultName}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 inline-flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white font-bold text-sm py-2.5 px-4 rounded-lg transition"
                      >
                        <Download size={16} /> Download
                      </a>
                      <a
                        href={resultUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 bg-white border border-green-300 text-green-800 hover:bg-green-100 font-bold text-sm py-2.5 px-4 rounded-lg transition"
                      >
                        <ExternalLink size={15} /> Preview
                      </a>
                      <button
                        type="button"
                        onClick={resetAll}
                        className="inline-flex items-center justify-center gap-1.5 bg-gray-900 hover:bg-black text-white font-bold text-sm py-2.5 px-4 rounded-lg transition cursor-pointer"
                      >
                        <RefreshCw size={14} /> New
                      </button>
                    </div>

                    {resultName.toLowerCase().endsWith('.pdf') && (
                      <ChainActions
                        fileUrl={resultUrl}
                        fileName={resultName}
                        currentTool="compress-pdf"
                      />
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}

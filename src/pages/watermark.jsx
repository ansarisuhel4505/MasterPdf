import React, { useState, useEffect, useCallback } from 'react';
import Head from 'next/head';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/router';
import { consumeChainFile } from '../lib/toolChain';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { PDFDocument, rgb, degrees, StandardFonts } from 'pdf-lib';
import {
  UploadCloud,
  X,
  Type,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  Download,
  Sliders,
  Shield,
  LayoutGrid,
  Stamp,
  Loader2,
} from 'lucide-react';

const Document = dynamic(
  () => import('react-pdf').then((mod) => mod.Document),
  { ssr: false }
);

const Page = dynamic(
  () => import('react-pdf').then((mod) => mod.Page),
  { ssr: false }
);

const DEFAULT_HEX = '#FF0000';

function normalizeHex(input, fallback = DEFAULT_HEX) {
  if (!input || typeof input !== 'string') return fallback;
  const trimmed = input.trim();
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  if (/^#[0-9a-fA-F]{6}$/.test(withHash)) return withHash.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(withHash)) {
    const [, r, g, b] = withHash;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

function hexToPdfRgb(hex) {
  const safe = normalizeHex(hex, DEFAULT_HEX);
  const r = parseInt(safe.slice(1, 3), 16) / 255;
  const g = parseInt(safe.slice(3, 5), 16) / 255;
  const b = parseInt(safe.slice(5, 7), 16) / 255;
  return rgb(r, g, b);
}

function parseCustomPages(input, totalPages) {
  if (!input || !totalPages) return [];
  const pages = new Set();
  const parts = input.split(',').map((p) => p.trim()).filter(Boolean);

  for (const part of parts) {
    if (part.includes('-')) {
      const [rawStart, rawEnd] = part.split('-').map((n) => Number(n.trim()));
      if (Number.isInteger(rawStart) && Number.isInteger(rawEnd)) {
        const start = Math.min(rawStart, rawEnd);
        const end = Math.max(rawStart, rawEnd);
        for (let i = start; i <= end; i += 1) {
          if (i >= 1 && i <= totalPages) pages.add(i);
        }
      }
    } else {
      const num = Number(part);
      if (Number.isInteger(num) && num >= 1 && num <= totalPages) {
        pages.add(num);
      }
    }
  }

  return Array.from(pages).sort((a, b) => a - b);
}

export default function AdvancedWatermark() {
  const router = useRouter();
useEffect(() => {
  if (!router.isReady || router.query.chain !== '1') return;
  consumeChainFile().then((handoff) => {
    if (handoff?.file) {
      handleFileChange({ target: { files: [handoff.file], value: '' } });
    }
  });
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [router.isReady, router.query.chain]);
```[cite: 22]
  const [workerReady, setWorkerReady] = useState(false);
  const [file, setFile] = useState(null);
  const [fileUrl, setFileUrl] = useState(null);
  const [isWatermarking, setIsWatermarking] = useState(false);
  const [numPages, setNumPages] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [statusMessage, setStatusMessage] = useState('');

  const [watermarkType, setWatermarkType] = useState('text');

  const [textOptions, setTextOptions] = useState({
    text: 'CONFIDENTIAL',
    color: DEFAULT_HEX,
    font: 'Helvetica-Bold',
    fontSize: 60,
    opacity: 30,
    rotation: -45,
    isMosaic: false,
    zIndex: 'overlay',
  });

  const [imageFile, setImageFile] = useState(null);
  const [imageUrl, setImageUrl] = useState(null);
  const [imageOptions, setImageOptions] = useState({
    scale: 50,
    opacity: 30,
    rotation: 0,
    isMosaic: false,
    zIndex: 'overlay',
  });

  const [pageRange, setPageRange] = useState('all');
  const [customPages, setCustomPages] = useState('');
  const [flattenPdf, setFlattenPdf] = useState(false);

  useEffect(() => {
    let active = true;
    import('react-pdf')
      .then(({ pdfjs }) => {
        if (!active) return;
        pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version || '3.11.174'}/build/pdf.worker.min.mjs`;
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
    return () => {
      if (fileUrl) URL.revokeObjectURL(fileUrl);
    };
  }, [fileUrl]);

  useEffect(() => {
    return () => {
      if (imageUrl) URL.revokeObjectURL(imageUrl);
    };
  }, [imageUrl]);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0];
    e.target.value = '';
    if (!selectedFile) return;

    const isPdf =
      selectedFile.type === 'application/pdf' ||
      selectedFile.name.toLowerCase().endsWith('.pdf');

    if (!isPdf) {
      alert('Please upload a valid PDF file.');
      return;
    }

    if (fileUrl) URL.revokeObjectURL(fileUrl);
    setFile(selectedFile);
    setFileUrl(URL.createObjectURL(selectedFile));
    setCurrentPage(1);
    setNumPages(null);
    setStatusMessage('');
  };

  const handleImageChange = (e) => {
    const selectedImg = e.target.files?.[0];
    e.target.value = '';
    if (!selectedImg) return;

    const isAllowed =
      selectedImg.type === 'image/jpeg' || selectedImg.type === 'image/png';
    if (!isAllowed) {
      alert('Please upload a valid JPG or PNG image.');
      return;
    }

    if (imageUrl) URL.revokeObjectURL(imageUrl);
    setImageFile(selectedImg);
    setImageUrl(URL.createObjectURL(selectedImg));
  };

  const removeFile = () => {
    if (fileUrl) URL.revokeObjectURL(fileUrl);
    setFile(null);
    setFileUrl(null);
    setNumPages(null);
    setCurrentPage(1);
    setStatusMessage('');
  };

  const onDocumentLoadSuccess = ({ numPages: total }) => {
    setNumPages(total);
    setCurrentPage((prev) => Math.min(Math.max(1, prev), total));
  };

  const resolveTargetPages = useCallback(
    (totalPdfPages) => {
      const all = Array.from({ length: totalPdfPages }, (_, i) => i + 1);
      if (pageRange === 'all') return all;
      if (pageRange === 'odd') return all.filter((p) => p % 2 !== 0);
      if (pageRange === 'even') return all.filter((p) => p % 2 === 0);
      if (pageRange === 'custom') return parseCustomPages(customPages, totalPdfPages);
      if (pageRange === 'current') return [currentPage];
      return all;
    },
    [pageRange, customPages, currentPage]
  );

  const shouldShowOverlayOnCurrentPage = () => {
    if (!numPages) return true;
    return resolveTargetPages(numPages).includes(currentPage);
  };

  const applyWatermark = async (downloadMode) => {
    if (!file || isWatermarking) return;

    if (watermarkType === 'text' && !textOptions.text.trim()) {
      alert('Please enter watermark text.');
      return;
    }
    if (watermarkType === 'image' && !imageFile) {
      alert('Please upload a PNG or JPG image.');
      return;
    }

    setIsWatermarking(true);
    setStatusMessage('');

    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: false });
      const pages = pdfDoc.getPages();
      const totalPdfPages = pages.length;

      const pagesToWatermark = resolveTargetPages(totalPdfPages);
      if (pagesToWatermark.length === 0) {
        alert('No valid pages matched your selection.');
        return;
      }

      const targetSet = new Set(pagesToWatermark);

      let customFont;
      let pdfImage;
      let imageDims;

      if (watermarkType === 'text') {
        const fontType =
          textOptions.font === 'Helvetica-Bold'
            ? StandardFonts.HelveticaBold
            : textOptions.font === 'Times-Italic'
            ? StandardFonts.TimesRomanItalic
            : StandardFonts.Helvetica;
        customFont = await pdfDoc.embedFont(fontType);
      } else {
        const imageBytes = await imageFile.arrayBuffer();
        pdfImage =
          imageFile.type === 'image/png'
            ? await pdfDoc.embedPng(imageBytes)
            : await pdfDoc.embedJpg(imageBytes);
        imageDims = pdfImage.scale(Number(imageOptions.scale) / 100);
      }

      const safeColor = normalizeHex(textOptions.color, DEFAULT_HEX);
      const pdfColor = hexToPdfRgb(safeColor);

      pages.forEach((page, index) => {
        const pageNum = index + 1;
        if (!targetSet.has(pageNum)) return;

        const { width, height } = page.getSize();

        if (watermarkType === 'text') {
          const fontSize = Math.max(6, Number(textOptions.fontSize) || 60);
          const rotationDeg = Number(textOptions.rotation) || 0;
          const angleRad = (rotationDeg * Math.PI) / 180;
          const opacity = Math.min(1, Math.max(0.05, Number(textOptions.opacity) / 100));
          const textWidth = customFont.widthOfTextAtSize(textOptions.text, fontSize);

          if (textOptions.isMosaic) {
            const stepX = Math.max(120, textWidth + 90);
            const stepY = Math.max(90, fontSize + 85);
            for (let x = -width * 0.5; x < width * 1.5; x += stepX) {
              for (let y = -height * 0.5; y < height * 1.5; y += stepY) {
                page.drawText(textOptions.text, {
                  x,
                  y,
                  size: fontSize,
                  font: customFont,
                  color: pdfColor,
                  opacity,
                  rotate: degrees(rotationDeg),
                });
              }
            }
          } else {
            const baselineOffset = fontSize * 0.35;
            const cx =
              width / 2 -
              (textWidth / 2) * Math.cos(angleRad) +
              baselineOffset * Math.sin(angleRad);
            const cy =
              height / 2 -
              (textWidth / 2) * Math.sin(angleRad) -
              baselineOffset * Math.cos(angleRad);

            page.drawText(textOptions.text, {
              x: cx,
              y: cy,
              size: fontSize,
              font: customFont,
              color: pdfColor,
              opacity,
              rotate: degrees(rotationDeg),
            });
          }
        } else if (pdfImage && imageDims) {
          const rotationDeg = Number(imageOptions.rotation) || 0;
          const opacity = Math.min(1, Math.max(0.05, Number(imageOptions.opacity) / 100));

          if (imageOptions.isMosaic) {
            const stepX = Math.max(80, imageDims.width + 50);
            const stepY = Math.max(80, imageDims.height + 50);
            for (let x = 0; x < width; x += stepX) {
              for (let y = 0; y < height; y += stepY) {
                page.drawImage(pdfImage, {
                  x,
                  y,
                  width: imageDims.width,
                  height: imageDims.height,
                  opacity,
                  rotate: degrees(rotationDeg),
                });
              }
            }
          } else {
            const cx = width / 2 - imageDims.width / 2;
            const cy = height / 2 - imageDims.height / 2;
            page.drawImage(pdfImage, {
              x: cx,
              y: cy,
              width: imageDims.width,
              height: imageDims.height,
              opacity,
              rotate: degrees(rotationDeg),
            });
          }
        }
      });

      if (flattenPdf) {
        try {
          const form = pdfDoc.getForm();
          form.flatten();
        } catch {
          // Document has no AcroForm fields to flatten
        }
      }

      let finalPdfBytes;
      if (downloadMode === 'only_watermarked') {
        const extractedDoc = await PDFDocument.create();
        const zeroBasedIndices = pagesToWatermark.map((p) => p - 1);
        const copiedPages = await extractedDoc.copyPages(pdfDoc, zeroBasedIndices);
        copiedPages.forEach((p) => extractedDoc.addPage(p));
        finalPdfBytes = await extractedDoc.save();
      } else {
        finalPdfBytes = await pdfDoc.save();
      }

      const blob = new Blob([finalPdfBytes], { type: 'application/pdf' });
      const blobUrl = URL.createObjectURL(blob);
      const prefix = downloadMode === 'only_watermarked' ? 'Extracted' : 'Watermarked';
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `MasterPdf_${prefix}_${file.name}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);

      setStatusMessage(
        `Applied watermark to ${pagesToWatermark.length} page(s) and downloaded.`
      );
    } catch (error) {
      console.error('Error adding watermark:', error);
      alert(
        'Failed to process PDF. It may be password-protected, encrypted, or corrupted.'
      );
    } finally {
      setIsWatermarking(false);
    }
  };

  const generateOverlayStyle = () => {
    if (watermarkType === 'text') {
      const safeColor = normalizeHex(textOptions.color, DEFAULT_HEX);
      return {
        color: safeColor,
        opacity: Number(textOptions.opacity) / 100,
        fontSize: `${Number(textOptions.fontSize)}px`,
        transform: `rotate(${Number(textOptions.rotation)}deg)`,
        transformOrigin: 'center center',
        fontFamily: textOptions.font.includes('Times')
          ? 'Times New Roman, serif'
          : 'Helvetica, Arial, sans-serif',
        fontWeight: textOptions.font.includes('Bold') ? 'bold' : 'normal',
        fontStyle: textOptions.font.includes('Italic') ? 'italic' : 'normal',
        mixBlendMode: textOptions.zIndex === 'background' ? 'multiply' : 'normal',
      };
    }

    return {
      opacity: Number(imageOptions.opacity) / 100,
      transform: `scale(${Number(imageOptions.scale) / 100}) rotate(${Number(imageOptions.rotation)}deg)`,
      transformOrigin: 'center center',
      mixBlendMode: imageOptions.zIndex === 'background' ? 'multiply' : 'normal',
    };
  };

  const activeMosaic =
    watermarkType === 'text' ? textOptions.isMosaic : imageOptions.isMosaic;
  const activeIsBg =
    (watermarkType === 'text' ? textOptions.zIndex : imageOptions.zIndex) ===
    'background';

  return (
    <div className="min-h-screen flex flex-col font-sans bg-[#F5F5F7]">
      <Head>
        <title>Advanced Watermark PDF | MasterPdf</title>
        <meta
          name="description"
          content="Add customizable text or image watermarks, mosaic tiling, page targeting, and live preview to PDFs in your browser."
        />
      </Head>

      <Navbar />

      <main className="flex-grow flex flex-col items-center justify-center p-6 mt-16 mb-10 max-w-7xl mx-auto w-full">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4 tracking-tight flex justify-center items-center gap-3">
            <Stamp className="text-[#E5322D]" size={36} /> Dynamic PDF Watermarker
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Design text or image watermarks with live preview, mosaic tiling, page targeting, and form flattening.
          </p>
        </div>

        <div className="w-full bg-white rounded-2xl shadow-sm border border-gray-200 p-6 flex flex-col relative min-h-[600px]">
          {!file ? (
            <div className="flex-grow flex items-center justify-center w-full h-full p-12">
              <div className="text-center border-2 border-dashed border-gray-300 rounded-xl p-16 w-full max-w-2xl bg-gray-50">
                <input
                  type="file"
                  id="file-upload"
                  accept=".pdf,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <label
                  htmlFor="file-upload"
                  className="cursor-pointer bg-[#E5322D] hover:bg-red-700 text-white text-xl font-bold py-5 px-10 rounded-xl inline-flex items-center gap-3 transition shadow-lg"
                >
                  <UploadCloud size={24} /> Upload PDF Document
                </label>
                <p className="mt-4 text-gray-500">Processed locally in your browser</p>
              </div>
            </div>
          ) : (
            <div className="w-full h-full flex flex-col lg:flex-row gap-8">
              {/* LEFT SIDE: LIVE PDF VIEWER */}
              <div className="w-full lg:w-7/12 flex flex-col items-center justify-start bg-gray-100 border border-gray-300 rounded-xl p-6 relative">
                <button
                  type="button"
                  onClick={removeFile}
                  aria-label="Remove PDF"
                  className="absolute top-4 right-4 z-50 bg-white shadow-md rounded-full p-2 text-gray-500 hover:text-red-500 transition cursor-pointer"
                >
                  <X size={20} />
                </button>

                <div className="flex-1 w-full flex items-center justify-center overflow-auto min-h-[450px]">
                  <div className="relative shadow-2xl bg-white inline-block">
                    {shouldShowOverlayOnCurrentPage() && (
                      <div className="absolute inset-0 pointer-events-none z-20 overflow-hidden">
                        {watermarkType === 'text' && textOptions.isMosaic ? (
                          <div className="w-full h-full flex flex-wrap content-start justify-start overflow-hidden">
                            {Array.from({ length: 30 }).map((_, i) => (
                              <div
                                key={i}
                                className="flex-shrink-0 p-8 whitespace-nowrap"
                                style={generateOverlayStyle()}
                              >
                                {textOptions.text}
                              </div>
                            ))}
                          </div>
                        ) : watermarkType === 'image' &&
                          imageOptions.isMosaic &&
                          imageUrl ? (
                          <div className="w-full h-full flex flex-wrap content-start justify-start overflow-hidden">
                            {Array.from({ length: 24 }).map((_, i) => (
                              <img
                                key={i}
                                src={imageUrl}
                                className="m-4 max-w-[120px] max-h-[120px] object-contain"
                                style={generateOverlayStyle()}
                                alt="Watermark tile"
                              />
                            ))}
                          </div>
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            {watermarkType === 'text' ? (
                              <span
                                className="whitespace-nowrap transition-all duration-75 text-center leading-none"
                                style={generateOverlayStyle()}
                              >
                                {textOptions.text}
                              </span>
                            ) : imageUrl ? (
                              <img
                                src={imageUrl}
                                style={generateOverlayStyle()}
                                className="transition-all duration-75 max-w-[80%] max-h-[80%] object-contain"
                                alt="Watermark preview"
                              />
                            ) : null}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="relative z-10">
                      {workerReady && fileUrl && (
                        <Document
                          file={fileUrl}
                          onLoadSuccess={onDocumentLoadSuccess}
                          loading={
                            <Loader2
                              className="animate-spin text-blue-500 m-10"
                              size={40}
                            />
                          }
                        >
                          <Page
                            pageNumber={currentPage}
                            renderTextLayer={false}
                            renderAnnotationLayer={false}
                            width={450}
                          />
                        </Document>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between w-full max-w-[450px]">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                    className="flex items-center gap-1 px-4 py-2 bg-white border rounded-lg shadow-sm disabled:opacity-50 hover:bg-gray-50 font-bold text-sm cursor-pointer"
                  >
                    <ChevronLeft size={16} /> Prev
                  </button>
                  <span className="text-sm font-bold text-gray-700">
                    Page {currentPage} of {numPages || '...'}
                  </span>
                  <button
                    type="button"
                    disabled={!numPages || currentPage >= numPages}
                    onClick={() =>
                      setCurrentPage((prev) =>
                        numPages ? Math.min(numPages, prev + 1) : prev + 1
                      )
                    }
                    className="flex items-center gap-1 px-4 py-2 bg-white border rounded-lg shadow-sm disabled:opacity-50 hover:bg-gray-50 font-bold text-sm cursor-pointer"
                  >
                    Next <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              {/* RIGHT SIDE: CONTROLS */}
              <div className="w-full lg:w-5/12 flex flex-col overflow-y-auto pr-2 max-h-[800px]">
                <div className="flex rounded-lg bg-gray-100 p-1 mb-6">
                  <button
                    type="button"
                    onClick={() => setWatermarkType('text')}
                    className={`flex-1 py-2 text-sm font-bold rounded-md flex items-center justify-center gap-2 transition cursor-pointer ${
                      watermarkType === 'text'
                        ? 'bg-white shadow text-blue-600'
                        : 'text-gray-500 hover:bg-gray-200'
                    }`}
                  >
                    <Type size={16} /> Text Watermark
                  </button>
                  <button
                    type="button"
                    onClick={() => setWatermarkType('image')}
                    className={`flex-1 py-2 text-sm font-bold rounded-md flex items-center justify-center gap-2 transition cursor-pointer ${
                      watermarkType === 'image'
                        ? 'bg-white shadow text-blue-600'
                        : 'text-gray-500 hover:bg-gray-200'
                    }`}
                  >
                    <ImageIcon size={16} /> Image/Logo
                  </button>
                </div>

                <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 mb-6">
                  <h2 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                    <Sliders size={16} /> Appearance & Style
                  </h2>

                  {watermarkType === 'text' ? (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-gray-500 mb-1">
                          TEXT CONTENT
                        </label>
                        <input
                          type="text"
                          value={textOptions.text}
                          onChange={(e) =>
                            setTextOptions({ ...textOptions, text: e.target.value })
                          }
                          className="w-full border rounded-lg p-2 font-bold focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-gray-500 mb-1">
                            FONT STYLE
                          </label>
                          <select
                            value={textOptions.font}
                            onChange={(e) =>
                              setTextOptions({ ...textOptions, font: e.target.value })
                            }
                            className="w-full border rounded-lg p-2 text-sm bg-white"
                          >
                            <option value="Helvetica">Helvetica (Standard)</option>
                            <option value="Helvetica-Bold">Helvetica Bold</option>
                            <option value="Times-Italic">Times Italic</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-500 mb-1">
                            COLOR (HEX)
                          </label>
                          <div className="flex gap-2">
                            <input
                              type="color"
                              value={normalizeHex(textOptions.color, DEFAULT_HEX)}
                              onChange={(e) =>
                                setTextOptions({
                                  ...textOptions,
                                  color: e.target.value.toUpperCase(),
                                })
                              }
                              className="h-9 w-12 rounded cursor-pointer border bg-white"
                            />
                            <input
                              type="text"
                              value={textOptions.color}
                              onChange={(e) =>
                                setTextOptions({ ...textOptions, color: e.target.value })
                              }
                              onBlur={() =>
                                setTextOptions((prev) => ({
                                  ...prev,
                                  color: normalizeHex(prev.color, DEFAULT_HEX),
                                }))
                              }
                              className="w-full border rounded-lg p-2 text-sm uppercase bg-white"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 pt-2">
                        <div>
                          <label className="block text-xs font-bold text-gray-500 mb-1">
                            SIZE ({textOptions.fontSize}px)
                          </label>
                          <input
                            type="range"
                            min="10"
                            max="200"
                            value={textOptions.fontSize}
                            onChange={(e) =>
                              setTextOptions({
                                ...textOptions,
                                fontSize: Number(e.target.value),
                              })
                            }
                            className="w-full accent-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-500 mb-1">
                            OPACITY ({textOptions.opacity}%)
                          </label>
                          <input
                            type="range"
                            min="5"
                            max="100"
                            value={textOptions.opacity}
                            onChange={(e) =>
                              setTextOptions({
                                ...textOptions,
                                opacity: Number(e.target.value),
                              })
                            }
                            className="w-full accent-blue-500"
                          />
                        </div>
                        <div className="col-span-2">
                          <label className="block text-xs font-bold text-gray-500 mb-1">
                            ROTATION ANGLE ({textOptions.rotation}°)
                          </label>
                          <input
                            type="range"
                            min="-180"
                            max="180"
                            value={textOptions.rotation}
                            onChange={(e) =>
                              setTextOptions({
                                ...textOptions,
                                rotation: Number(e.target.value),
                              })
                            }
                            className="w-full accent-blue-500"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-gray-500 mb-1">
                          UPLOAD IMAGE (PNG/JPG)
                        </label>
                        <input
                          type="file"
                          accept="image/png, image/jpeg"
                          onChange={handleImageChange}
                          className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4 pt-2">
                        <div>
                          <label className="block text-xs font-bold text-gray-500 mb-1">
                            SCALE SIZE ({imageOptions.scale}%)
                          </label>
                          <input
                            type="range"
                            min="10"
                            max="300"
                            value={imageOptions.scale}
                            onChange={(e) =>
                              setImageOptions({
                                ...imageOptions,
                                scale: Number(e.target.value),
                              })
                            }
                            className="w-full accent-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-500 mb-1">
                            OPACITY ({imageOptions.opacity}%)
                          </label>
                          <input
                            type="range"
                            min="5"
                            max="100"
                            value={imageOptions.opacity}
                            onChange={(e) =>
                              setImageOptions({
                                ...imageOptions,
                                opacity: Number(e.target.value),
                              })
                            }
                            className="w-full accent-blue-500"
                          />
                        </div>
                        <div className="col-span-2">
                          <label className="block text-xs font-bold text-gray-500 mb-1">
                            ROTATION ANGLE ({imageOptions.rotation}°)
                          </label>
                          <input
                            type="range"
                            min="-180"
                            max="180"
                            value={imageOptions.rotation}
                            onChange={(e) =>
                              setImageOptions({
                                ...imageOptions,
                                rotation: Number(e.target.value),
                              })
                            }
                            className="w-full accent-blue-500"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 mb-6">
                  <h2 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                    <LayoutGrid size={16} /> Layout & Target Pages
                  </h2>

                  <div className="flex flex-wrap gap-4 mb-4 border-b border-gray-200 pb-4">
                    <label className="flex items-center gap-2 cursor-pointer text-sm font-bold">
                      <input
                        type="checkbox"
                        checked={activeMosaic}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          if (watermarkType === 'text') {
                            setTextOptions((prev) => ({ ...prev, isMosaic: checked }));
                          } else {
                            setImageOptions((prev) => ({ ...prev, isMosaic: checked }));
                          }
                        }}
                        className="w-4 h-4 accent-blue-600"
                      />
                      Mosaic (Tile Pattern)
                    </label>
                    <label
                      className="flex items-center gap-2 cursor-pointer text-sm font-bold"
                      title="Multiply blend mode preview"
                    >
                      <input
                        type="checkbox"
                        checked={activeIsBg}
                        onChange={(e) => {
                          const z = e.target.checked ? 'background' : 'overlay';
                          if (watermarkType === 'text') {
                            setTextOptions((prev) => ({ ...prev, zIndex: z }));
                          } else {
                            setImageOptions((prev) => ({ ...prev, zIndex: z }));
                          }
                        }}
                        className="w-4 h-4 accent-blue-600"
                      />
                      Blend as Background
                    </label>
                  </div>

                  <label className="block text-xs font-bold text-gray-500 mb-2">
                    APPLY WATERMARK TO:
                  </label>
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    {[
                      { id: 'all', label: 'All Pages' },
                      { id: 'odd', label: 'Odd Pages' },
                      { id: 'even', label: 'Even Pages' },
                      { id: 'custom', label: 'Custom Range' },
                    ].map((range) => (
                      <button
                        key={range.id}
                        type="button"
                        onClick={() => setPageRange(range.id)}
                        className={`py-2 px-2 text-xs font-bold border rounded-md transition cursor-pointer ${
                          pageRange === range.id
                            ? 'border-[#E5322D] bg-red-50 text-[#E5322D]'
                            : 'border-gray-200 text-gray-600 hover:border-gray-400'
                        }`}
                      >
                        {range.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setPageRange('current')}
                    className={`w-full py-2 text-xs font-bold border rounded-md transition cursor-pointer ${
                      pageRange === 'current'
                        ? 'bg-gray-900 text-white border-gray-900'
                        : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-100'
                    }`}
                  >
                    Apply ONLY to Current Page ({currentPage})
                  </button>

                  {pageRange === 'custom' && (
                    <div className="mt-3">
                      <input
                        type="text"
                        value={customPages}
                        onChange={(e) => setCustomPages(e.target.value)}
                        placeholder="e.g. 1-5, 8, 11-13"
                        className="w-full border border-gray-300 rounded-md py-2 px-3 text-sm bg-white"
                      />
                    </div>
                  )}
                </div>

                <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                  <h2 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                    <Shield size={16} /> Security & Export
                  </h2>

                  <label className="flex items-center gap-2 cursor-pointer text-sm font-bold text-red-600 mb-4 bg-red-50 p-2 rounded border border-red-100">
                    <input
                      type="checkbox"
                      checked={flattenPdf}
                      onChange={(e) => setFlattenPdf(e.target.checked)}
                      className="w-4 h-4 accent-red-600"
                    />
                    Flatten Form Fields (Locks fillable fields)
                  </label>

                  <div className="flex flex-col gap-3">
                    <button
                      type="button"
                      onClick={() => applyWatermark('full_document')}
                      disabled={isWatermarking}
                      className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-white font-bold text-sm bg-[#E5322D] hover:bg-red-700 transition shadow-md disabled:bg-gray-400 cursor-pointer"
                    >
                      {isWatermarking ? (
                        <Loader2 className="animate-spin" size={18} />
                      ) : (
                        <Download size={18} />
                      )}
                      Download FULL PDF
                    </button>

                    {pageRange !== 'all' && (
                      <button
                        type="button"
                        onClick={() => applyWatermark('only_watermarked')}
                        disabled={isWatermarking}
                        className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-gray-700 font-bold text-sm bg-white border-2 border-gray-300 hover:bg-gray-50 transition shadow-sm disabled:opacity-50 cursor-pointer"
                      >
                        Extract & Download ONLY Watermarked Pages
                      </button>
                    )}
                  </div>

                  {statusMessage && (
                    <p className="mt-3 text-xs font-semibold text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                      {statusMessage}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Head from 'next/head';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import {
  UploadCloud,
  FileText,
  X,
  ScanText,
  Settings,
  Copy,
  CheckCircle2,
  Download,
  FileJson,
  FileSpreadsheet,
  FileSearch,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';
import { upload } from '@vercel/blob/client';

const PAGE_URL = 'https://pdftools.suhelansari.tech/ocr-pdf';
const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024;
const ALLOWED_EXTS = new Set(['pdf', 'jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'tiff', 'tif']);
const IMAGE_EXTS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'tiff', 'tif']);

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

function getFileExt(file) {
  const fromName = String(file?.name || '').split('.').pop().toLowerCase();
  if (ALLOWED_EXTS.has(fromName)) return fromName;
  const mime = String(file?.type || '').toLowerCase();
  if (mime === 'application/pdf') return 'pdf';
  if (mime === 'image/jpeg') return 'jpg';
  if (mime === 'image/png') return 'png';
  if (mime === 'image/webp') return 'webp';
  if (mime === 'image/gif') return 'gif';
  if (mime === 'image/bmp') return 'bmp';
  if (mime === 'image/tiff') return 'tiff';
  return '';
}

function getSafeBaseName(fileName = 'document') {
  const base = String(fileName).replace(/\.[^/.]+$/, '');
  const cleaned = base.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9._-]/g, '');
  return cleaned || 'document';
}

export default function OcrPdf() {
  const [file, setFile] = useState(null);
  const [sourceExt, setSourceExt] = useState('');
  const [imagePreviewUrl, setImagePreviewUrl] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [extractedText, setExtractedText] = useState('');
  const [downloadLink, setDownloadLink] = useState('');
  const [copied, setCopied] = useState(false);
  const [outputFormat, setOutputFormat] = useState('txt');
  const [toast, setToast] = useState(null);

  const previewRef = useRef('');
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3500);
  }, []);

  useEffect(() => {
    // Pre-warm Render converter server silently so conversions start instantly
    fetch('https://masterpdf-converter-api.onrender.com/health', { mode: 'no-cors' }).catch(() => {});
    return () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const resetStates = useCallback(() => {
    setExtractedText('');
    setDownloadLink('');
    setCopied(false);
  }, []);

  const loadSelectedFile = useCallback(
    (selectedFile) => {
      if (!selectedFile) return;
      const ext = getFileExt(selectedFile);
      if (!ext) {
        showToast('Please upload a valid PDF or image (JPG, PNG, WebP).', 'error');
        return;
      }
      if (selectedFile.size > MAX_FILE_SIZE_BYTES) {
        showToast('File exceeds the 100 MB limit.', 'error');
        return;
      }

      if (previewRef.current) {
        URL.revokeObjectURL(previewRef.current);
        previewRef.current = '';
      }

      if (IMAGE_EXTS.has(ext)) {
        const url = URL.createObjectURL(selectedFile);
        previewRef.current = url;
        setImagePreviewUrl(url);
      } else {
        setImagePreviewUrl('');
      }

      setFile(selectedFile);
      setSourceExt(ext);
      resetStates();
    },
    [resetStates, showToast]
  );

  // Support Ctrl+V pasting screenshots directly for instant OCR
  useEffect(() => {
    const onPaste = (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i += 1) {
        if (items[i].type.startsWith('image/')) {
          const pasted = items[i].getAsFile();
          if (pasted) {
            loadSelectedFile(pasted);
            showToast('Image pasted from clipboard!');
            break;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [loadSelectedFile, showToast]);

  const handleFileChange = (e) => {
    loadSelectedFile(e.target.files?.[0]);
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    loadSelectedFile(e.dataTransfer?.files?.[0]);
  };

  const removeFile = () => {
    if (previewRef.current) {
      URL.revokeObjectURL(previewRef.current);
      previewRef.current = '';
    }
    setImagePreviewUrl('');
    setFile(null);
    setSourceExt('');
    resetStates();
  };

  const handleCopy = async () => {
    if (!extractedText) return;
    try {
      await navigator.clipboard.writeText(extractedText);
      setCopied(true);
      showToast('Copied extracted text!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Could not copy automatically. Please select and copy manually.', 'error');
    }
  };

  const downloadTextFile = () => {
    if (!extractedText || !file) return;
    const blob = new Blob([extractedText], { type: 'text/plain;charset=utf-8' });
    downloadBlob(blob, `MasterPdf_OCR_${getSafeBaseName(file.name)}.txt`);
  };

  const performOcr = async () => {
    if (!file || isProcessing) return;
    setIsProcessing(true);
    resetStates();

    try {
      // INSTANT LOCAL OCR for images when Raw Text (.txt) is selected (zero server upload/timeout)
      if (outputFormat === 'txt' && IMAGE_EXTS.has(sourceExt)) {
        const TesseractMod = await import('tesseract.js');
        const Tesseract = TesseractMod.default || TesseractMod;
        const { data: { text } } = await Tesseract.recognize(file, 'eng');
        setExtractedText(text?.trim() || 'No text could be found in this image.');
        showToast('Text extracted instantly in your browser!');
        return;
      }
      const uploadName = `${getSafeBaseName(file.name)}.${sourceExt || 'pdf'}`;
      const blob = await upload(uploadName, file, {
        access: 'public',
        handleUploadUrl: '/api/upload',
      });

      const response = await fetch('/api/master-convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'ocr-pdf',
          fileUrl: blob.url,
          format: outputFormat,
          sourceFormat: sourceExt,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data?.downloadUrl) {
        throw new Error(data?.error || 'OCR processing failed.');
      }

      if (outputFormat === 'txt') {
        const textResponse = await fetch(data.downloadUrl);
        if (!textResponse.ok) {
          throw new Error('Failed to fetch extracted OCR text.');
        }
        const textContent = await textResponse.text();
        setExtractedText(
          textContent || 'No text could be found or extracted from this document.'
        );
        showToast('Text extracted successfully!');
      } else {
        setDownloadLink(data.downloadUrl);
        showToast('OCR conversion complete! Ready to download.');
      }
    } catch (error) {
      console.error('OCR error:', error);
      showToast(error?.message || 'Server connection failed.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const outExt = outputFormat === 'pdfa' ? 'pdf' : outputFormat;
  const outputFileName = `MasterPdf_OCR_${getSafeBaseName(file?.name)}.${outExt}`;

  return (
    <div className="min-h-screen flex flex-col font-sans bg-[#F5F5F7]">
      <Head>
        <title>OCR PDF & Image to Text Online Free | MasterPdf</title>
        <meta
          name="description"
          content="Extract text from scanned PDFs and images (JPG, PNG, WebP) into Raw Text, Searchable PDF, Word, or Excel for free with MasterPdf."
        />
        <meta
          name="keywords"
          content="ocr pdf, image to text, extract text from pdf, scanned pdf to word, jpg to text, searchable pdf, masterpdf"
        />
        <meta property="og:title" content="OCR PDF & Image to Text Online Free | MasterPdf" />
        <meta
          property="og:description"
          content="Convert scanned PDFs and photos into searchable PDF, Word, Excel, or editable text instantly."
        />
        <meta property="og:url" content={PAGE_URL} />
        <link rel="canonical" href={PAGE_URL} key="canonical" />
      </Head>

      <Navbar />

      <main className="flex-grow flex flex-col items-center justify-center p-4 sm:p-6 mt-16 mb-10">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-xs font-bold mb-4">
            <ScanText size={14} /> PDF & Image OCR Engine
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-3 tracking-tight">
            Advanced Document & Image OCR
          </h1>
          <p className="text-base sm:text-lg text-gray-600 max-w-2xl mx-auto">
            Upload a scanned PDF or image (or press <kbd className="px-1.5 py-0.5 bg-white border rounded text-xs font-bold">Ctrl+V</kbd>) to extract text, searchable PDF, Word, or Excel.
          </p>
        </div>

        <div className="w-full max-w-6xl bg-white rounded-2xl shadow-sm border border-gray-200 p-6 sm:p-8 min-h-[480px] flex flex-col items-center justify-center relative">
          {!file ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`text-center w-full border-2 border-dashed rounded-2xl py-16 px-6 transition ${
                isDragging ? 'border-yellow-500 bg-yellow-50/40' : 'border-gray-300 bg-gray-50'
              }`}
            >
              <input
                type="file"
                id="file-upload"
                accept=".pdf,.jpg,.jpeg,.png,.webp,.gif,.bmp,.tiff,application/pdf,image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <label
                htmlFor="file-upload"
                className="cursor-pointer bg-yellow-500 hover:bg-yellow-600 text-white text-lg sm:text-xl font-bold py-5 px-10 rounded-xl inline-flex items-center gap-3 transition shadow-lg hover:shadow-xl"
              >
                <UploadCloud size={26} /> Upload PDF or Image
              </label>
              <p className="text-xs sm:text-sm text-gray-500 mt-4">
                Supports PDF, JPG, PNG, WebP, TIFF • Drag & drop or Ctrl+V screenshot
              </p>
            </div>
          ) : (
            <div className="w-full h-full flex flex-col md:flex-row gap-8 items-start pt-2">
              <div className="w-full md:w-1/3 flex flex-col justify-between bg-gray-50 border border-gray-200 rounded-xl p-6 relative">
                <button
                  type="button"
                  onClick={removeFile}
                  aria-label="Remove file"
                  className="absolute top-3 right-3 bg-white border border-gray-200 text-gray-500 hover:text-red-500 rounded-full p-2 shadow-sm transition cursor-pointer"
                >
                  <X size={18} />
                </button>

                <div className="flex flex-col items-center mt-2">
                  {imagePreviewUrl ? (
                    <img
                      src={imagePreviewUrl}
                      alt="Uploaded preview"
                      className="max-h-36 object-contain rounded-lg border border-gray-200 bg-white mb-3 shadow-sm"
                    />
                  ) : (
                    <FileText size={58} className="text-yellow-500 mb-3 opacity-90" />
                  )}
                  <p className="text-sm text-gray-800 font-bold text-center break-words w-full px-2">
                    {file.name}
                  </p>
                  <span className="mt-1 text-[11px] font-bold uppercase text-yellow-700 bg-yellow-100 px-2 py-0.5 rounded-full">
                    {sourceExt}
                  </span>
                </div>

                <div className="bg-white p-4 rounded-xl border border-gray-200 mt-5 shadow-sm">
                  <p className="text-sm font-bold text-gray-900 mb-3 border-b pb-2">
                    Select Output Format
                  </p>

                  <div className="flex flex-col gap-2.5">
                    {[
                      {
                        id: 'txt',
                        title: 'Raw Text (.txt)',
                        sub: 'Best for AI and quick copy-pasting',
                        icon: FileJson,
                      },
                      {
                        id: 'pdfa',
                        title: 'Searchable PDF',
                        sub: 'Adds invisible text layer for archiving',
                        icon: FileSearch,
                      },
                      {
                        id: 'docx',
                        title: 'Microsoft Word',
                        sub: 'Reconstructs layout for editing',
                        icon: FileText,
                      },
                      {
                        id: 'xlsx',
                        title: 'Microsoft Excel',
                        sub: 'Extracts tables and invoice data',
                        icon: FileSpreadsheet,
                      },
                    ].map((opt) => {
                      const Icon = opt.icon;
                      const active = outputFormat === opt.id;
                      return (
                        <label
                          key={opt.id}
                          className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer transition ${
                            active
                              ? 'border-yellow-500 bg-yellow-50'
                              : 'border-gray-200 hover:bg-gray-50'
                          }`}
                        >
                          <input
                            type="radio"
                            name="format"
                            value={opt.id}
                            checked={active}
                            onChange={(e) => {
                              setOutputFormat(e.target.value);
                              resetStates();
                            }}
                            className="hidden"
                          />
                          <Icon
                            size={18}
                            className={active ? 'text-yellow-600' : 'text-gray-400'}
                          />
                          <div>
                            <p className="text-sm font-bold text-gray-800">{opt.title}</p>
                            <p className="text-[10px] text-gray-500">{opt.sub}</p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={performOcr}
                  disabled={isProcessing}
                  className="w-full mt-5 flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl text-white font-bold text-sm transition shadow-md bg-gray-900 hover:bg-black disabled:bg-gray-400 cursor-pointer"
                >
                  {isProcessing ? (
                    <>
                      <Settings className="animate-spin" size={18} /> Processing...
                    </>
                  ) : (
                    <>
                      Run OCR Engine <ScanText size={18} />
                    </>
                  )}
                </button>
              </div>

              <div className="w-full md:w-2/3 flex flex-col min-h-[450px]">
                <div className="flex justify-between items-center mb-4 border-b pb-2">
                  <h2 className="text-xl font-bold text-gray-900">Output Result</h2>
                  {extractedText && outputFormat === 'txt' && (
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={handleCopy}
                        className="flex items-center gap-1 text-sm font-semibold text-gray-600 hover:text-yellow-600 transition cursor-pointer"
                      >
                        {copied ? (
                          <>
                            <CheckCircle2 size={16} className="text-green-500" /> Copied!
                          </>
                        ) : (
                          <>
                            <Copy size={16} /> Copy
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={downloadTextFile}
                        className="flex items-center gap-1 text-sm font-semibold text-white bg-gray-800 px-3 py-1 rounded hover:bg-black transition cursor-pointer"
                      >
                        <Download size={16} /> Save .txt
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex-grow bg-white border border-gray-200 rounded-xl p-6 overflow-y-auto shadow-inner flex flex-col justify-center">
                  {!extractedText && !downloadLink ? (
                    <div className="h-full flex flex-col items-center justify-center text-gray-400">
                      <ScanText size={50} className="mb-4 opacity-30" />
                      <p className="text-sm font-medium">
                        Select your desired format and run the OCR engine.
                      </p>
                    </div>
                  ) : outputFormat === 'txt' ? (
                    <textarea
                      className="w-full h-full min-h-[320px] resize-none outline-none text-gray-800 text-[14px] leading-relaxed font-mono"
                      value={extractedText}
                      onChange={(e) => setExtractedText(e.target.value)}
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-center">
                      <CheckCircle2 size={58} className="text-green-500 mb-4" />
                      <h3 className="text-2xl font-bold text-gray-900 mb-2">
                        Conversion Successful!
                      </h3>
                      <p className="text-gray-500 mb-6 text-sm">
                        Your file has been converted with OCR and is ready to download.
                      </p>
                      <div className="flex flex-wrap justify-center gap-3">
                        <a
                          href={downloadLink}
                          download={outputFileName}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 bg-yellow-500 hover:bg-yellow-600 text-white font-bold py-3.5 px-7 rounded-xl shadow-md transition"
                        >
                          <Download size={18} /> Download File
                        </a>
                        <a
                          href={downloadLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 bg-white border border-gray-300 hover:bg-gray-50 text-gray-800 font-bold py-3.5 px-5 rounded-xl transition"
                        >
                          <ExternalLink size={16} /> Open
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              </div>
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

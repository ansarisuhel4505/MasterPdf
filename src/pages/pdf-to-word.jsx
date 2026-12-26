import React, { useState, useRef, useEffect } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { consumeChainFile } from '../lib/toolChain';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { PDFDocument } from 'pdf-lib';
import { upload } from '@vercel/blob/client';
import {
  UploadCloud, FileText, ArrowRight, Settings, ScanText,
  History, Loader2, Trash2, CheckCircle2, FolderOpen, Layers, Globe
} from 'lucide-react';

async function getClientPdfJs() {
  const { pdfjs } = await import('react-pdf');
  if (pdfjs?.GlobalWorkerOptions && !pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjs.version || '4.4.168'}/build/pdf.worker.min.mjs`;
  }
  return pdfjs;
}

// FAST THUMBNAIL COMPONENT 
const PageThumbnail = ({ page, zoomLevel, removePage }) => {
  return (
    <div className="relative bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md p-2 transition-all">
      <div style={{ width: zoomLevel, height: zoomLevel * 1.3, overflow: 'hidden', position: 'relative' }} className="bg-gray-50 flex items-center justify-center rounded">
        {page.thumbnail ? (
          <img 
            src={page.thumbnail} 
            alt={`Page ${page.pageNumber}`} 
            className="w-full h-full object-contain pointer-events-none" 
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-gray-400">
            <FileText size={28} />
            <span className="text-[10px] mt-1">Page {page.pageNumber}</span>
          </div>
        )}
      </div>
      <div className="flex justify-between items-center mt-2 border-t pt-2">
        <span className="text-[10px] font-bold text-gray-500 truncate w-20" title={page.sourceFileName}>
          {page.sourceFileName}
        </span>
        <button onClick={() => removePage(page.id)} className="text-gray-400 hover:text-red-600 p-1 bg-red-50 rounded-md transition-colors" title="Remove Page">
          <Trash2 size={14} />
        </button>
      </div>
      <span className="absolute top-1 left-1 text-[10px] font-bold bg-gray-800 text-white px-1.5 py-0.5 rounded shadow pointer-events-none">
        {page.pageNumber}
      </span>
    </div>
  );
};

export default function PdfToWord() {
  const router = useRouter();
  const [pages, setPages] = useState([]);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = (msg, type = 'error') => {
    setToast({ msg, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3500);
  };
  const [isConverting, setIsConverting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [dragActive, setDragActive] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(120);
  
  const [ocrEnabled, setOcrEnabled] = useState(true);
  const [ocrLanguage, setOcrLanguage] = useState('en'); 
  const [highQuality, setHighQuality] = useState(true);
  const [preserveLayout, setPreserveLayout] = useState(true);
  
  const [recentFiles, setRecentFiles] = useState([]);
  const dragCounter = useRef(0);
  const progressInterval = useRef(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('masterpdf-recent-word');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setRecentFiles(parsed);
      }
    } catch {
      // Ignore malformed storage
    }
    return () => {
      clearInterval(progressInterval.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!router.isReady || router.query.chain !== '1') return;
    consumeChainFile().then(async (handoff) => {
      if (!handoff?.file) return;
      try {
        const sourceId = `src-${Date.now()}-${Math.random()}`;
        const extracted = await extractPagesFromPDF(handoff.file, sourceId);
        setPages((prev) => [...prev, ...extracted]);
        showToast('Loaded file from previous tool!', 'success');
      } catch {
        showToast('Could not read handed-off PDF.', 'error');
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router.isReady, router.query.chain]);

  // FAST BASE64 THUMBNAIL EXTRACTOR (with pdf-lib fallback so file selection never fails)
  const extractPagesFromPDF = async (file, sourceId) => {
    const arrayBuffer = await file.arrayBuffer();

    try {
      const uint8Array = new Uint8Array(arrayBuffer.slice(0));
      const pdfjs = await getClientPdfJs();
      const pdfJsDoc = await pdfjs.getDocument({ data: uint8Array }).promise;
      const totalPages = pdfJsDoc.numPages;
      const newPages = [];

      for (let i = 1; i <= totalPages; i++) {
        const page = await pdfJsDoc.getPage(i);
        const viewport = page.getViewport({ scale: 0.5 });
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.width = viewport.width;
        canvas.height = viewport.height;

        await page.render({ canvasContext: context, viewport }).promise;
        newPages.push({
          id: `page-${sourceId}-${i - 1}`,
          sourceId,
          sourceFileName: file.name,
          pageNumber: i,
          thumbnail: canvas.toDataURL('image/jpeg', 0.8),
          file,
        });
      }
      return newPages;
    } catch (pdfjsErr) {
      console.warn('PDF.js thumbnail fallback:', pdfjsErr);
      const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
      const totalPages = pdfDoc.getPageCount();
      return Array.from({ length: totalPages }, (_, idx) => ({
        id: `page-${sourceId}-${idx}`,
        sourceId,
        sourceFileName: file.name,
        pageNumber: idx + 1,
        thumbnail: null,
        file,
      }));
    }
  };

  const handleFileChange = async (e) => {
    if (!e.target.files) return;
    const selectedFiles = Array.from(e.target.files);
    const validPdfs = selectedFiles.filter(f => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'));
    
    if (validPdfs.length === 0) {
      showToast("Please upload valid PDF files only.", "error");
      return;
    }

    const newPages = [];
    for (const file of validPdfs) {
      const sourceId = `src-${Date.now()}-${Math.random()}`;
      try {
        const extracted = await extractPagesFromPDF(file, sourceId);
        newPages.push(...extracted);
      } catch (err) {
        showToast(`Failed to read ${file.name}. File might be corrupted.`, "error");
      }
    }
    setPages(prev => [...prev, ...newPages]);
    e.target.value = null;
  };

  const handleDragEnter = (e) => { e.preventDefault(); dragCounter.current++; setDragActive(true); };
  const handleDragLeave = (e) => { e.preventDefault(); dragCounter.current--; if (dragCounter.current === 0) setDragActive(false); };
  const handleDrop = async (e) => { 
    e.preventDefault(); setDragActive(false); 
    const droppedFiles = Array.from(e.dataTransfer.files).filter(f => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'));
    
    if (droppedFiles.length > 0) {
      const newPages = [];
      for (const file of droppedFiles) {
        const sourceId = `src-${Date.now()}-${Math.random()}`;
        try {
          const extracted = await extractPagesFromPDF(file, sourceId);
          newPages.push(...extracted);
        } catch (err) {
          showToast(`Failed to read ${file.name}.`, "error");
        }
      }
      setPages(prev => [...prev, ...newPages]);
    }
  };

  const removePage = (pageId) => {
    setPages(prev => prev.filter(p => p.id !== pageId));
  };

  const clearAll = () => {
    setPages([]);
  };

  const startProgressSimulation = () => {
    setProgress(0);
    progressInterval.current = setInterval(() => {
      setProgress(prev => {
        if (prev >= 90) { clearInterval(progressInterval.current); return prev; }
        return prev + Math.floor(Math.random() * 10);
      });
    }, 400);
  };

  const convertToWord = async () => {
    if (pages.length === 0) return;
    setIsConverting(true);
    startProgressSimulation();

    try {
      const newPdf = await PDFDocument.create();
      const loadedPdfs = {};

      for (const page of pages) {
        let sourcePdf = loadedPdfs[page.sourceId];
        if (!sourcePdf) {
          const freshBuffer = await page.file.arrayBuffer();
          sourcePdf = await PDFDocument.load(freshBuffer, { ignoreEncryption: true });
          loadedPdfs[page.sourceId] = sourcePdf;
        }
        const [copiedPage] = await newPdf.copyPages(sourcePdf, [page.pageNumber - 1]);
        newPdf.addPage(copiedPage);
      }

      const finalPdfBytes = await newPdf.save();
      const finalBlob = new Blob([finalPdfBytes], { type: 'application/pdf' });
      const mainFilename = pages[0].sourceFileName.replace('.pdf', '');

      // 1. SAFE UPLOAD: Vercel Blob par wapas upload karna taaki 4.5MB limit hit na ho
      const uploadedBlob = await upload(`to_word_${Date.now()}.pdf`, finalBlob, {
        access: 'public',
        handleUploadUrl: '/api/upload',
      });

      if (!uploadedBlob || !uploadedBlob.url) {
        throw new Error("Failed to upload file to temporary storage. Please try again.");
      }

      // 2. CONVERT API CALL
      const response = await fetch('/api/master-convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          action: 'pdf-to-word', 
          fileUrl: uploadedBlob.url, // URL bheja, Base64 nahi
          options: {
            ocrEnabled: ocrEnabled,
            ocrLanguage: ocrLanguage,
            highQuality: highQuality,
            preserveLayout: preserveLayout
          }
        }),
      });
      
      const data = await response.json();
      
      if (response.ok && data.downloadUrl) {
        // FAST LOCAL DOWNLOAD
        const docRes = await fetch(data.downloadUrl);
        const docBlob = await docRes.blob();
        const localUrl = URL.createObjectURL(docBlob);

        clearInterval(progressInterval.current);
        setProgress(100);
        
        const link = document.createElement('a');
        link.href = localUrl;
        link.setAttribute('download', `${mainFilename}_MasterPdf.docx`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        setTimeout(() => URL.revokeObjectURL(localUrl), 2000); 

        const newRecent = [{ name: `${mainFilename}.docx`, time: new Date().toLocaleString() }, ...recentFiles].slice(0, 5);
        setRecentFiles(newRecent);
        try { localStorage.setItem('masterpdf-recent-word', JSON.stringify(newRecent)); } catch {}
        showToast('Word document downloaded!', 'success');
      } else {
        showToast(`Conversion Failed: ${data.error || "Unknown error"}`, "error");
      }
    } catch (error) {
      console.error(error);
      showToast(error.message || "Failed to connect to conversion server.", "error");
    } finally {
      clearInterval(progressInterval.current);
      setTimeout(() => { setProgress(0); setIsConverting(false); }, 1000);
    }
  };

  return (
    <div className="min-h-screen flex flex-col font-sans bg-[#F5F5F7]">
      <Head>
        <title>Convert PDF to Word Online Free (DOCX) | MasterPdf</title>
        <meta
          name="description"
          content="Convert PDF documents into editable Microsoft Word (DOCX) files online for free with smart OCR and layout preservation on MasterPdf."
        />
        <meta
          name="keywords"
          content="pdf to word, convert pdf to docx, pdf to doc, free pdf to word converter, ocr pdf to word, masterpdf"
        />
        <meta property="og:title" content="Convert PDF to Word Online Free (DOCX) | MasterPdf" />
        <meta
          property="og:description"
          content="Extract pages and convert PDF files into accurate, editable Word documents online for free."
        />
      </Head>

      <Navbar />
      
      <main className="flex-grow flex flex-col items-center p-4 sm:p-6 mt-16 mb-10">
        <div className="text-center mb-8 max-w-3xl">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4 tracking-tight">PDF to Word Converter</h1>
          <p className="text-lg text-gray-600">
            Extract pages and convert them into highly accurate, editable Word documents. Layout formatting preserved perfectly.
          </p>
        </div>
        
        <div 
          className={`w-full max-w-6xl bg-white rounded-2xl shadow-sm border p-4 sm:p-8 min-h-[500px] flex flex-col items-center transition-all ${dragActive ? 'border-dashed border-4 border-blue-400 bg-blue-50' : 'border-gray-200'}`}
          onDragEnter={handleDragEnter}
          onDragOver={(e) => e.preventDefault()}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {pages.length === 0 && !isConverting ? (
            <div className="flex flex-col items-center justify-center h-full w-full py-20">
              <input type="file" id="file-upload" accept=".pdf" multiple onChange={handleFileChange} className="hidden" />
              <label htmlFor="file-upload" className="cursor-pointer bg-[#2563EB] hover:bg-blue-700 text-white text-xl font-bold py-6 px-12 rounded-xl inline-flex items-center gap-3 transition shadow-lg hover:shadow-xl transform hover:-translate-y-1">
                <UploadCloud size={28} /> Select PDF files
              </label>
              <p className="text-gray-500 mt-4 font-medium">or Drag & Drop your PDFs here</p>
            </div>
          ) : !isConverting ? (
            <div className="w-full flex flex-col lg:flex-row gap-6">
              
              <div className="w-full lg:w-80 flex-shrink-0 bg-gray-50 border rounded-xl p-5 h-fit">
                <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><Settings size={20}/> Advanced Settings</h3>
                
                <div className="space-y-4">
                  <label className="flex items-start gap-3 p-3 bg-white border rounded-lg cursor-pointer hover:border-blue-300 transition">
                    <input type="checkbox" checked={preserveLayout} onChange={(e) => setPreserveLayout(e.target.checked)} className="mt-1 w-5 h-5 accent-blue-600" />
                    <div>
                      <span className="block font-bold text-gray-900 flex items-center gap-1"><FileText size={16}/> Preserve Layout</span>
                      <span className="text-xs text-gray-500">Keeps tables, columns, and margins exactly as in the PDF.</span>
                    </div>
                  </label>

                  <label className="flex items-start gap-3 p-3 bg-white border rounded-lg cursor-pointer hover:border-blue-300 transition">
                    <input type="checkbox" checked={ocrEnabled} onChange={(e) => setOcrEnabled(e.target.checked)} className="mt-1 w-5 h-5 accent-blue-600" />
                    <div>
                      <span className="block font-bold text-gray-900 flex items-center gap-1"><ScanText size={16}/> Smart OCR Engine</span>
                      <span className="text-xs text-gray-500">Extracts text from scanned images and photos.</span>
                    </div>
                  </label>

                  {ocrEnabled && (
                    <div className="pl-2 pr-2">
                      <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1"><Globe size={14}/> Document Language</label>
                     <select value={ocrLanguage} onChange={(e) => setOcrLanguage(e.target.value)} className="w-full p-2 border rounded-md text-sm bg-white focus:ring-2 focus:ring-blue-500 outline-none">
                      <option value="en">English</option>
                      <option value="es">Spanish</option>
                      <option value="fr">French</option>
                      <option value="de">German</option>
                    </select>
                    </div>
                  )}

                  <label className="flex items-start gap-3 p-3 bg-white border rounded-lg cursor-pointer hover:border-blue-300 transition">
                    <input type="checkbox" checked={highQuality} onChange={(e) => setHighQuality(e.target.checked)} className="mt-1 w-5 h-5 accent-blue-600" />
                    <div>
                      <span className="block font-bold text-gray-900 flex items-center gap-1"><CheckCircle2 size={16}/> High Quality Scan</span>
                      <span className="text-xs text-gray-500">300 DPI processing for maximum text clarity.</span>
                    </div>
                  </label>
                  
                  <button onClick={convertToWord} className="w-full mt-4 flex items-center justify-center gap-2 py-4 bg-[#2563EB] hover:bg-blue-700 text-white font-bold rounded-xl shadow-md transition transform hover:-translate-y-0.5">
                    <FolderOpen size={20}/> Convert to Word <ArrowRight size={20}/>
                  </button>
                </div>
              </div>

              <div className="flex-1">
                <div className="flex items-center justify-between mb-4 border-b pb-2">
                  <h3 className="font-bold text-lg flex items-center gap-2"><Layers size={20}/> Selected Pages ({pages.length})</h3>
                  <div className="flex items-center gap-3">
                    <input type="file" id="add-more" accept=".pdf" multiple onChange={handleFileChange} className="hidden" />
                    <label htmlFor="add-more" className="text-sm font-bold text-blue-600 hover:text-blue-800 cursor-pointer">
                      + Add More PDFs
                    </label>
                    <button onClick={clearAll} className="text-sm font-bold text-red-500 hover:text-red-700 flex items-center gap-1">
                      <Trash2 size={16}/> Clear All
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 max-h-[600px] overflow-y-auto p-2 bg-gray-50 rounded-xl border border-gray-200">
                  {pages.map((page) => (
                    <PageThumbnail key={page.id} page={page} zoomLevel={zoomLevel} removePage={removePage} />
                  ))}
                </div>
              </div>

            </div>
          ) : (
            <div className="w-full flex flex-col items-center justify-center h-[400px]">
              <div className="relative w-24 h-24 mb-6">
                <svg className="animate-spin w-full h-full text-gray-200" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="45" fill="none" strokeWidth="8"></circle>
                </svg>
                <svg className="animate-spin absolute top-0 left-0 w-full h-full text-[#2563EB]" viewBox="0 0 100 100" style={{ animationDuration: '1.5s' }}>
                  <circle cx="50" cy="50" r="45" fill="none" strokeWidth="8" strokeDasharray="283" strokeDashoffset={283 - (283 * progress) / 100} strokeLinecap="round"></circle>
                </svg>
                <div className="absolute inset-0 flex items-center justify-center font-bold text-xl text-gray-800">
                  {progress}%
                </div>
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-2">Converting Document</h3>
              <p className="text-gray-500 font-medium">Applying OCR and reconstructing layout...</p>
            </div>
          )}
        </div>

        {recentFiles.length > 0 && !isConverting && pages.length === 0 && (
          <div className="mt-12 w-full max-w-4xl bg-white p-6 rounded-xl border shadow-sm">
            <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2 border-b pb-2">
              <History size={20} className="text-gray-500"/> Recent Word Conversions
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {recentFiles.map((item, i) => (
                <div key={i} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-100 hover:border-blue-300 transition">
                  <FileText size={24} className="text-blue-600" />
                  <div className="overflow-hidden">
                    <p className="text-sm font-bold text-gray-900 truncate">{item.name}</p>
                    <p className="text-xs text-gray-500">{item.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
      <Footer />
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg text-white text-sm font-semibold ${
            toast.type === 'error' ? 'bg-red-600' : 'bg-green-600'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}

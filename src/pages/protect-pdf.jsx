import React, { useState, useRef, useEffect } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ChainActions from '../components/ChainActions';
import { consumeChainFile } from '../lib/toolChain';
import {
  UploadCloud,
  FileText,
  X,
  Lock,
  Settings,
  Download,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import { upload } from '@vercel/blob/client';

const PAGE_URL = 'https://pdftools.suhelansari.tech/protect-pdf';
const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024;

function sanitizeBaseName(name = 'document.pdf') {
  const base = String(name).replace(/\.pdf$/i, '');
  const cleaned = base.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9._-]/g, '');
  return cleaned || 'document';
}

export default function ProtectPdf() {
  const router = useRouter();
  const [file, setFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProtecting, setIsProtecting] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [resultUrl, setResultUrl] = useState('');
  const [resultName, setResultName] = useState('');
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Auto-load PDF handed off from another MasterPdf tool (?chain=1)
  useEffect(() => {
    if (!router.isReady || router.query.chain !== '1') return;
    consumeChainFile().then((handoff) => {
      if (handoff?.file) {
        loadFile(handoff.file);
        showToast('Loaded file from previous tool!');
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router.isReady, router.query.chain]);

  const loadFile = (selectedFile) => {
    if (!selectedFile) return;
    const isPdf =
      selectedFile.type === 'application/pdf' ||
      selectedFile.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setErrorMsg('Please upload a valid PDF file.');
      return;
    }
    if (selectedFile.size > MAX_FILE_SIZE_BYTES) {
      setErrorMsg('File exceeds the 100 MB limit.');
      return;
    }
    setFile(selectedFile);
    setPassword('');
    setConfirmPassword('');
    setErrorMsg('');
    setResultUrl('');
    setResultName('');
  };

  const handleFileChange = (e) => {
    loadFile(e.target.files?.[0]);
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    loadFile(e.dataTransfer?.files?.[0]);
  };

  const removeFile = () => {
    setFile(null);
    setPassword('');
    setConfirmPassword('');
    setErrorMsg('');
    setResultUrl('');
    setResultName('');
  };

  const protectPdf = async () => {
    if (!file || isProtecting) return;

    if (password.length < 4) {
      setErrorMsg('Password must be at least 4 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setErrorMsg('');
    setResultUrl('');
    setIsProtecting(true);

    try {
      const blob = await upload(file.name, file, {
        access: 'public',
        handleUploadUrl: '/api/upload',
      });

      const res = await fetch('/api/master-convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'protect-pdf',
          fileUrl: blob.url,
          password,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.downloadUrl) {
        setResultUrl(data.downloadUrl);
        setResultName(`MasterPdf_Protected_${sanitizeBaseName(file.name)}.pdf`);
        showToast('PDF encrypted successfully!');
      } else {
        throw new Error(data.error || 'Failed to encrypt PDF.');
      }
    } catch (error) {
      console.error('Error protecting PDF:', error);
      const msg = error?.message || 'Server connection failed.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setIsProtecting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col font-sans bg-[#F5F5F7]">
      <Head>
        <title>Protect PDF Files Online Free | MasterPdf</title>
        <meta
          name="description"
          content="Encrypt your PDF with a strong password to prevent unauthorized access. Free online PDF protector by MasterPdf."
        />
        <meta
          name="keywords"
          content="protect pdf, encrypt pdf, add password to pdf, secure pdf, masterpdf"
        />
        <meta property="og:title" content="Protect PDF Files Online Free | MasterPdf" />
        <meta
          property="og:description"
          content="Encrypt your PDF with a strong password to prevent unauthorized access."
        />
        <meta property="og:url" content={PAGE_URL} />
        <link rel="canonical" href={PAGE_URL} key="canonical" />
      </Head>

      <Navbar />

      <main className="flex-grow flex flex-col items-center justify-center p-4 sm:p-6 mt-16 mb-10">
        <div className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-3 tracking-tight">
            Protect PDF file
          </h1>
          <p className="text-base sm:text-lg text-gray-600 max-w-2xl mx-auto">
            Encrypt your PDF with a password to prevent unauthorized viewing or copying.
          </p>
        </div>

        <div className="w-full max-w-5xl bg-white rounded-2xl shadow-sm border border-gray-200 p-6 sm:p-8 min-h-[440px] flex flex-col items-center justify-center relative">
          {!file ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`text-center w-full border-2 border-dashed rounded-2xl py-14 px-6 transition ${
                isDragging ? 'border-[#E5322D] bg-red-50/40' : 'border-gray-300 bg-gray-50'
              }`}
            >
              <input
                type="file"
                id="file-upload"
                accept=".pdf,application/pdf"
                onChange={handleFileChange}
                className="hidden"
              />
              <label
                htmlFor="file-upload"
                className="cursor-pointer bg-[#E5322D] hover:bg-red-700 text-white text-lg sm:text-xl font-bold py-5 px-10 rounded-xl inline-flex items-center gap-3 transition shadow-lg"
              >
                <UploadCloud size={26} />
                Select PDF file
              </label>
              <p className="mt-4 text-gray-500 text-sm">or drop PDF here (max 100 MB)</p>

              <div className="mt-6 flex items-center justify-center gap-2 text-blue-700 bg-blue-50 border border-blue-200 w-fit mx-auto px-4 py-2 rounded-full text-xs font-semibold">
                <ShieldCheck size={15} /> Encrypted over HTTPS — temporary input files are auto-deleted after processing.
              </div>

              {errorMsg && (
                <p className="mt-4 text-sm text-red-600 font-semibold">{errorMsg}</p>
              )}
            </div>
          ) : (
            <div className="w-full h-full flex flex-col md:flex-row gap-8 items-start pt-2">
              <div className="w-full md:w-1/2 flex flex-col items-center justify-center bg-gray-50 border border-gray-200 rounded-xl p-8 relative min-h-[340px]">
                <button
                  type="button"
                  onClick={removeFile}
                  aria-label="Remove PDF"
                  className="absolute top-4 right-4 bg-white border border-gray-200 text-gray-500 hover:text-red-500 rounded-full p-2 shadow-sm transition cursor-pointer"
                >
                  <X size={20} />
                </button>
                <FileText size={78} className="text-[#E5322D] mb-4 opacity-90" />
                <p className="text-sm text-gray-800 font-bold text-center break-words w-full px-4">
                  {file.name}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>

              <div className="w-full md:w-1/2 flex flex-col justify-between min-h-[340px]">
                <div>
                  <h2 className="text-xl font-bold text-gray-900 mb-5 border-b pb-2">
                    Set up a password
                  </h2>

                  <div className="flex flex-col gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                        Type password
                      </label>
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          setErrorMsg('');
                        }}
                        placeholder="Enter password (min 4 characters)"
                        className={`w-full border rounded-lg p-3 focus:outline-none focus:ring-2 ${
                          errorMsg
                            ? 'border-red-500 focus:ring-red-200'
                            : 'border-gray-300 focus:ring-[#E5322D]'
                        }`}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                        Repeat password
                      </label>
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value);
                          setErrorMsg('');
                        }}
                        placeholder="Repeat password"
                        className={`w-full border rounded-lg p-3 focus:outline-none focus:ring-2 ${
                          errorMsg
                            ? 'border-red-500 focus:ring-red-200'
                            : 'border-gray-300 focus:ring-[#E5322D]'
                        }`}
                      />
                    </div>

                    {errorMsg && (
                      <div className="flex items-center gap-2 text-red-600 text-sm font-medium bg-red-50 border border-red-200 rounded-lg p-2.5">
                        <AlertTriangle size={16} className="shrink-0" />
                        <span>{errorMsg}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-6 space-y-3">
                  <button
                    type="button"
                    onClick={protectPdf}
                    disabled={isProtecting || !password || !confirmPassword}
                    className="w-full flex items-center justify-center gap-2 px-8 py-4 rounded-xl text-white font-bold text-lg transition shadow-md bg-[#E5322D] hover:bg-red-700 disabled:bg-gray-400 cursor-pointer"
                  >
                    {isProtecting ? (
                      <>
                        <Settings className="animate-spin" size={22} /> Encrypting...
                      </>
                    ) : (
                      <>
                        Protect PDF <Lock size={22} />
                      </>
                    )}
                  </button>

                  {resultUrl && (
                    <div className="bg-green-50 border border-green-200 rounded-xl p-4 space-y-3">
                      <div className="flex items-center gap-2 text-green-800 font-bold text-sm">
                        <CheckCircle2 size={18} /> Protected PDF Ready!
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <a
                          href={resultUrl}
                          download={resultName}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 inline-flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white font-bold text-sm py-2.5 px-4 rounded-lg"
                        >
                          <Download size={16} /> Download
                        </a>
                        <a
                          href={resultUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 bg-white border border-green-300 text-green-800 font-bold text-sm py-2.5 px-4 rounded-lg"
                        >
                          <ExternalLink size={15} /> Open
                        </a>
                        <button
                          type="button"
                          onClick={removeFile}
                          className="inline-flex items-center justify-center gap-1.5 bg-gray-900 text-white font-bold text-sm py-2.5 px-4 rounded-lg cursor-pointer"
                        >
                          <RefreshCw size={14} /> New
                        </button>
                      </div>

                      <ChainActions
                        fileUrl={resultUrl}
                        fileName={resultName}
                        currentTool="protect-pdf"
                      />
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

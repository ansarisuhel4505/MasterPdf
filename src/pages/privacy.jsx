import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { ShieldCheck, Cpu, Cloud, Trash2, Lock, Mail } from 'lucide-react';

const PAGE_URL = 'https://pdftools.suhelansari.tech/privacy';

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen flex flex-col font-sans bg-[#F5F5F7] text-gray-900">
      <Head>
        <title>Privacy Policy | MasterPdf</title>
        <meta
          name="description"
          content="Read how MasterPdf handles your PDFs and images across local browser tools and temporary cloud conversions."
        />
        <link rel="canonical" href={PAGE_URL} key="canonical" />
      </Head>

      <Navbar />

      <main className="flex-grow max-w-4xl w-full mx-auto px-4 sm:px-6 pt-28 pb-16">
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 sm:p-10 space-y-8">
          <header className="border-b border-gray-100 pb-6">
            <div className="inline-flex items-center gap-2 bg-green-100 text-green-800 px-3 py-1 rounded-full text-xs font-bold mb-3">
              <ShieldCheck size={14} /> Privacy & Data Transparency
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-gray-900 tracking-tight">
              Privacy Policy
            </h1>
            <p className="text-xs text-gray-500 mt-2">
              Last updated: December 26, 2026
            </p>
          </header>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Cpu size={18} className="text-green-600" /> 1. Local Browser-Side Tools
            </h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              Many MasterPdf tools—including Split PDF, Rotate PDF, Organize PDF, Edit PDF, Sign
              PDF, Watermark, Page Numbers, PDF Forms, Scan to PDF (Tesseract.js), and AI
              Background Remover—run locally inside your browser. Files opened in these tools stay
              on your device and are not uploaded to our servers.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Cloud size={18} className="text-blue-600" /> 2. Cloud-Assisted & AI Tools
            </h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              Tools requiring server-side conversion or AI processing—such as Office conversions
              (Word, Excel, PowerPoint, HTML, PDF/A), PDF Compression, Repair PDF, OCR PDF,
              Protect/Unlock PDF, AI Summarizer, Translate PDF, Compare PDF, and AI Redact
              Detection—upload files temporarily over HTTPS to process your request via Vercel
              Blob, our Self-Hosted Converter API, and Groq APIs.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Trash2 size={18} className="text-[#E5322D]" /> 3. Temporary Storage & Auto-Deletion
            </h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              Uploaded input files and intermediate temporary files for single-step conversions are
              deleted automatically after processing completes. We do not sell, rent, or use your
              documents to train custom AI models.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Lock size={18} className="text-indigo-600" /> 4. Accounts, Cookies & Local Storage
            </h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              You can use MasterPdf without creating an account. If you choose to sign in with
              Google, we only store basic profile identifiers (name, email, avatar) required for
              authentication. Some tools save recent tool history or language/theme preferences in
              your browser's localStorage, which you can clear at any time.
            </p>
          </section>

          <section className="space-y-3 border-t border-gray-100 pt-6">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Mail size={18} className="text-gray-700" /> 5. Contact
            </h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              For privacy questions or removal requests, contact{' '}
              <a
                href="mailto:ansarisuhel4505@gmail.com"
                className="text-[#E5322D] font-semibold hover:underline"
              >
                ansarisuhel4505@gmail.com
              </a>
              . Also review our{' '}
              <Link href="/terms" className="text-[#E5322D] font-semibold hover:underline">
                Terms of Service
              </Link>
              .
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}

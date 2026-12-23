import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import {
  AlertTriangle,
  ArrowRight,
  Home,
  Sparkles,
  Layers,
  Eraser,
  FileCode2,
  FileSpreadsheet,
  Scissors,
} from 'lucide-react';

const POPULAR_TOOLS = [
  { name: 'Merge PDF', href: '/merge-pdf', icon: Layers, color: 'text-red-500' },
  { name: 'Split PDF', href: '/split-pdf', icon: Scissors, color: 'text-orange-500' },
  { name: 'Excel to PDF', href: '/excel-to-pdf', icon: FileSpreadsheet, color: 'text-green-600' },
  { name: 'AI Summarizer', href: '/ai-summarizer', icon: Sparkles, color: 'text-indigo-600' },
  { name: 'PDF to Markdown', href: '/pdf-to-markdown', icon: FileCode2, color: 'text-gray-700' },
  { name: 'Background Remover', href: '/background-remover', icon: Eraser, color: 'text-pink-600' },
];

export default function Custom404() {
  return (
    <div className="min-h-screen flex flex-col font-sans bg-[#F5F5F7] text-gray-900">
      <Head>
        <title>Page Not Found (404) | MasterPdf</title>
        <meta name="robots" content="noindex, follow" />
        <meta
          name="description"
          content="The page you requested could not be found on MasterPdf. Browse our free online PDF, OCR, and AI document tools."
        />
      </Head>

      <Navbar />

      <main className="flex-grow flex flex-col items-center justify-center px-4 sm:px-6 pt-28 pb-16">
        <div className="w-full max-w-2xl bg-white border border-gray-200 rounded-2xl shadow-sm p-8 sm:p-10 text-center mb-10">
          <div className="w-16 h-16 rounded-2xl bg-red-50 text-[#E5322D] flex items-center justify-center mx-auto mb-5">
            <AlertTriangle size={34} />
          </div>
          <p className="text-sm font-bold tracking-widest text-[#E5322D] mb-2">
            ERROR 404
          </p>
          <h1 className="text-3xl sm:text-4xl font-black text-gray-900 mb-3 tracking-tight">
            Page Not Found
          </h1>
          <p className="text-sm sm:text-base text-gray-600 mb-7 max-w-md mx-auto leading-relaxed">
            The URL you opened does not exist or may have moved. Head back to the
            homepage or jump straight into one of the popular tools below.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 bg-[#E5322D] hover:bg-red-700 text-white font-bold px-6 py-3 rounded-xl shadow-sm transition"
          >
            <Home size={18} />
            Back to All Tools
          </Link>
        </div>

        <section aria-labelledby="popular-tools-heading" className="w-full max-w-4xl">
          <h2
            id="popular-tools-heading"
            className="text-lg font-bold text-gray-900 mb-4 text-center"
          >
            Popular MasterPdf Tools
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
            {POPULAR_TOOLS.map((tool) => {
              const Icon = tool.icon;
              return (
                <Link
                  key={tool.href}
                  href={tool.href}
                  className="bg-white border border-gray-200 hover:border-[#E5322D] rounded-xl p-4 shadow-sm flex items-center justify-between gap-3 transition"
                >
                  <span className="flex items-center gap-2.5 text-sm font-semibold text-gray-900">
                    <Icon size={18} className={`${tool.color} shrink-0`} />
                    {tool.name}
                  </span>
                  <ArrowRight size={15} className="text-gray-400 shrink-0" />
                </Link>
              );
            })}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

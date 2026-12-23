import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import {
  Shield,
  Zap,
  Globe,
  Code2,
  Cpu,
  Cloud,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

const SITE_URL = 'https://pdftools.suhelansari.tech';
const PAGE_URL = `${SITE_URL}/about`;
const PORTFOLIO_URL = 'https://suhelansari.tech';

const schemaData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Person',
      '@id': `${SITE_URL}/#suhel`,
      name: 'Suhel Ansari',
      jobTitle: 'Full-Stack Developer & Computer Science Student',
      url: PORTFOLIO_URL,
      sameAs: [
        PORTFOLIO_URL,
        'https://github.com/ansarisuhel4505',
        'https://www.linkedin.com/in/suhelansari-recgonda/',
      ],
      affiliation: {
        '@type': 'CollegeOrUniversity',
        name: 'Rajkiya Engineering College Gonda',
      },
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Kushinagar',
        addressRegion: 'Uttar Pradesh',
        addressCountry: 'IN',
      },
      knowsAbout: [
        'Web Development',
        'Next.js',
        'React',
        'PDF Processing',
        'Machine Learning',
      ],
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      name: 'MasterPdf',
      url: `${SITE_URL}/`,
      description:
        'MasterPdf is a free online PDF utility suite with 32 tools for merging, splitting, compressing, converting, editing, signing, OCR, and AI summarization.',
      creator: {
        '@id': `${SITE_URL}/#suhel`,
      },
      publisher: {
        '@id': `${SITE_URL}/#suhel`,
      },
    },
    {
      '@type': 'AboutPage',
      '@id': `${PAGE_URL}#webpage`,
      url: PAGE_URL,
      name: 'About Suhel Ansari & MasterPdf',
      isPartOf: {
        '@id': `${SITE_URL}/#website`,
      },
      about: {
        '@id': `${SITE_URL}/#website`,
      },
      mainEntity: {
        '@id': `${SITE_URL}/#suhel`,
      },
    },
  ],
};

const QUICK_LINKS = [
  { name: 'AI Summarizer', href: '/ai-summarizer' },
  { name: 'Background Remover', href: '/background-remover' },
  { name: 'PDF to Markdown', href: '/pdf-to-markdown' },
  { name: 'Excel to PDF', href: '/excel-to-pdf' },
  { name: 'Merge PDF', href: '/merge-pdf' },
  { name: 'All Services', href: '/services' },
];

export default function About() {
  return (
    <div className="min-h-screen flex flex-col font-sans bg-[#F5F5F7] text-gray-900">
      <Head>
        <title>About MasterPdf & Suhel Ansari | Free Online PDF Tools</title>
        <meta
          name="description"
          content="Learn about MasterPdf, a free hybrid browser-and-cloud PDF suite with 32 document, OCR, and AI tools built by Suhel Ansari in Uttar Pradesh, India."
        />
        <meta name="robots" content="index, follow" />
        <meta
          property="og:title"
          content="About MasterPdf & Suhel Ansari | Free Online PDF Tools"
        />
        <meta
          property="og:description"
          content="How MasterPdf combines local browser processing and cloud conversion APIs for 32 free PDF, OCR, and AI utilities."
        />
        <meta property="og:url" content={PAGE_URL} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="MasterPdf" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta
          name="twitter:title"
          content="About MasterPdf & Suhel Ansari | Free Online PDF Tools"
        />
        <meta
          name="twitter:description"
          content="Built by Suhel Ansari — 32 free PDF, Office conversion, OCR, and AI document tools in one web app."
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaData) }}
        />
      </Head>

      <Navbar />

      <main className="flex-grow flex flex-col items-center px-4 sm:px-6 pt-28 pb-16">
        {/* Hero */}
        <header className="text-center mb-12 w-full max-w-4xl">
          <p className="inline-flex items-center gap-2 bg-white border border-gray-200 px-3.5 py-1 rounded-full text-xs font-semibold text-gray-700 shadow-sm mb-4">
            About MasterPdf
          </p>
          <h1 className="text-3xl sm:text-5xl font-black text-gray-900 mb-6 tracking-tight leading-tight">
            Making Document Workflow{' '}
            <span className="text-[#E5322D]">Effortless.</span>
          </h1>
          <p className="text-base sm:text-xl text-gray-600 leading-relaxed max-w-3xl mx-auto">
            MasterPdf is a free online PDF and document utility platform built to
            handle merging, splitting, Office conversions, OCR, and AI
            summarization in one clean web app—without subscription paywalls.
          </p>
        </header>

        {/* Core Pillars */}
        <section
          aria-labelledby="pillars-heading"
          className="w-full max-w-6xl mb-16"
        >
          <h2 id="pillars-heading" className="sr-only">
            Why MasterPdf
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-200 text-center">
              <Shield className="mx-auto text-[#E5322D] mb-4" size={40} />
              <h3 className="text-xl font-bold text-gray-800 mb-2">
                Hybrid Privacy Design
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Everyday edits, page organization, signing, Tesseract OCR scans,
                and AI background removal run right in your browser, keeping
                those files on your device.
              </p>
            </div>
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-200 text-center">
              <Zap className="mx-auto text-[#E5322D] mb-4" size={40} />
              <h3 className="text-xl font-bold text-gray-800 mb-2">
                Fast Web Workflows
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Built with Next.js and React, MasterPdf loads directly in
                desktop and mobile browsers with zero forced desktop installs or
                heavy popup clutter.
              </p>
            </div>
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-200 text-center">
              <Globe className="mx-auto text-[#E5322D] mb-4" size={40} />
              <h3 className="text-xl font-bold text-gray-800 mb-2">
                Built in India
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Engineered in Uttar Pradesh for students, developers, and teams
                worldwide who need reliable PDF and AI document utilities for
                free.
              </p>
            </div>
          </div>
        </section>

        {/* Honest Architecture Transparency */}
        <section
          aria-labelledby="how-it-works-heading"
          className="w-full max-w-5xl bg-white rounded-3xl shadow-sm border border-gray-200 p-8 sm:p-10 mb-16"
        >
          <h2
            id="how-it-works-heading"
            className="text-2xl sm:text-3xl font-black text-gray-900 mb-3 text-center"
          >
            How Your Files Are Processed
          </h2>
          <p className="text-sm sm:text-base text-gray-600 text-center max-w-2xl mx-auto mb-8">
            Transparency matters when working with documents. Depending on the
            tool you pick, MasterPdf uses one of two processing paths:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-gray-50 border border-gray-200 rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-green-100 text-green-700 flex items-center justify-center shrink-0">
                  <Cpu size={20} />
                </div>
                <h3 className="text-lg font-bold text-gray-900">
                  Client-Side (In Browser)
                </h3>
              </div>
              <p className="text-sm text-gray-600 leading-relaxed mb-3">
                Processed locally inside browser memory and WebAssembly without
                uploading your files to a conversion server:
              </p>
              <ul className="space-y-1.5 text-sm text-gray-700">
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-green-600 shrink-0" />
                  Split, Rotate, Organize, Crop & Page Numbers
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-green-600 shrink-0" />
                  Edit PDF, Sign PDF, Watermark & PDF Forms
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-green-600 shrink-0" />
                  Scan to PDF (Tesseract.js OCR) & Background Remover
                </li>
              </ul>
            </div>

            <div className="bg-gray-50 border border-gray-200 rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                  <Cloud size={20} />
                </div>
                <h3 className="text-lg font-bold text-gray-900">
                  Cloud-Assisted (Serverless API)
                </h3>
              </div>
              <p className="text-sm text-gray-600 leading-relaxed mb-3">
                Transferred via temporary cloud storage (up to 100 MB per file)
                when heavy conversion fidelity or LLM processing is required:
              </p>
              <ul className="space-y-1.5 text-sm text-gray-700">
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-blue-600 shrink-0" />
                  Word, Excel, PowerPoint, HTML & PDF/A Conversions
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-blue-600 shrink-0" />
                  Compress PDF, Repair PDF, OCR PDF & Protect/Unlock
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-blue-600 shrink-0" />
                  AI Summarizer, Translate PDF, Compare & Redact Detection
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Meet the Developer */}
        <section
          aria-labelledby="developer-heading"
          className="w-full max-w-4xl bg-white rounded-3xl shadow-sm border border-gray-200 p-8 sm:p-10 flex flex-col md:flex-row items-center gap-8 mb-14"
        >
          <div className="flex-shrink-0 w-28 h-28 bg-gray-100 rounded-full flex items-center justify-center border-4 border-gray-200">
            <Code2 size={44} className="text-[#E5322D]" />
          </div>
          <div className="text-center md:text-left">
            <h2
              id="developer-heading"
              className="text-2xl font-black text-gray-900 mb-2"
            >
              Meet the Developer
            </h2>
            <p className="text-gray-600 mb-4 text-sm sm:text-base leading-relaxed">
              MasterPdf is engineered and maintained by{' '}
              <strong className="text-gray-900">Suhel Ansari</strong>, a B.Tech
              Computer Science & Engineering student at{' '}
              <strong className="text-gray-900">
                Rajkiya Engineering College Gonda
              </strong>
              , from Kushinagar, Uttar Pradesh, India. The project started with
              a simple goal: give students and everyday users fast, modern PDF
              and AI document utilities in one place without paywalls.
            </p>
            <div className="flex flex-wrap justify-center md:justify-start gap-2.5">
              <a
                href={PORTFOLIO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-bold bg-gray-100 hover:bg-gray-200 dark:hover:bg-slate-700 px-3.5 py-1.5 rounded-full text-gray-800 transition"
              >
                Portfolio
              </a>
              <a
                href="https://github.com/ansarisuhel4505"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-bold bg-gray-100 hover:bg-gray-200 dark:hover:bg-slate-700 px-3.5 py-1.5 rounded-full text-gray-800 transition"
              >
                GitHub
              </a>
              <a
                href="https://www.linkedin.com/in/suhelansari-recgonda/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-bold bg-gray-100 hover:bg-gray-200 dark:hover:bg-slate-700 px-3.5 py-1.5 rounded-full text-gray-800 transition"
              >
                LinkedIn
              </a>
              <span className="text-xs font-bold bg-gray-100 px-3.5 py-1.5 rounded-full text-gray-700">
                Uttar Pradesh, India
              </span>
            </div>
          </div>
        </section>

        {/* Internal Links */}
        <section
          aria-labelledby="explore-heading"
          className="w-full max-w-4xl text-center"
        >
          <h2
            id="explore-heading"
            className="text-xl font-bold text-gray-900 mb-4"
          >
            Explore Popular MasterPdf Tools
          </h2>
          <div className="flex flex-wrap justify-center gap-3">
            {QUICK_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex items-center gap-1.5 bg-white border border-gray-200 hover:border-[#E5322D] text-gray-800 text-sm font-semibold px-4 py-2 rounded-full shadow-sm transition"
              >
                {item.name}
                <ArrowRight size={14} className="text-[#E5322D]" />
              </Link>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

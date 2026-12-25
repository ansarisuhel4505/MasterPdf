import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { FileText } from 'lucide-react';

const PAGE_URL = 'https://pdftools.suhelansari.tech/terms';

export default function TermsOfService() {
  return (
    <div className="min-h-screen flex flex-col font-sans bg-[#F5F5F7] text-gray-900">
      <Head>
        <title>Terms of Service | MasterPdf</title>
        <meta
          name="description"
          content="Terms of Service for using MasterPdf free online PDF, OCR, image, and AI document tools."
        />
        <link rel="canonical" href={PAGE_URL} key="canonical" />
      </Head>

      <Navbar />

      <main className="flex-grow max-w-4xl w-full mx-auto px-4 sm:px-6 pt-28 pb-16">
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 sm:p-10 space-y-7">
          <header className="border-b border-gray-100 pb-6">
            <div className="inline-flex items-center gap-2 bg-red-100 text-[#E5322D] px-3 py-1 rounded-full text-xs font-bold mb-3">
              <FileText size={14} /> Legal
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-gray-900 tracking-tight">
              Terms of Service
            </h1>
            <p className="text-xs text-gray-500 mt-2">
              Last updated: December 26, 2026
            </p>
          </header>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-gray-900">1. Acceptance of Terms</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              By accessing or using MasterPdf (pdftools.suhelansari.tech), you agree to these
              Terms of Service and our{' '}
              <Link href="/privacy" className="text-[#E5322D] font-semibold hover:underline">
                Privacy Policy
              </Link>
              .
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-gray-900">2. Acceptable Use</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              You may only upload and process files that you own or have legal permission to use.
              Automated scraping, abuse of API quotas, uploading malware/executable payloads, or
              attempting to bypass rate limits is strictly prohibited.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-gray-900">3. Document Ownership</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              You retain 100% ownership and intellectual property rights over all files you upload
              or generate on MasterPdf.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-gray-900">4. Service Availability & Disclaimer</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              MasterPdf is provided on an “as-is” and “as-available” basis.
              Always keep backups of original documents. Visual signatures created in browser tools
              are electronic visual marks and do not represent CA-issued cryptographic PKI
              certificates. AI outputs (summaries, translations, comparisons) should be reviewed
              for accuracy before official or legal use.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-gray-900">5. Contact</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              Questions regarding these terms can be sent to{' '}
              <a
                href="mailto:ansarisuhel4505@gmail.com"
                className="text-[#E5322D] font-semibold hover:underline"
              >
                ansarisuhel4505@gmail.com
              </a>
              .
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}

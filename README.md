# MasterPdf — Free Online PDF, OCR & AI Document Suite

**Live App:** [https://pdftools.suhelansari.tech](https://pdftools.suhelansari.tech)

MasterPdf is a fast, free, and privacy-focused web application offering **33+ PDF, Office conversion, OCR, image, and AI document tools** in one place — built with Next.js, PDF-lib, React-PDF, and Vercel Blob.

---

## Key Highlights

- **Hybrid Privacy Architecture:** Everyday tools (Split, Rotate, Organize, Crop, Edit, Sign, Watermark, Page Numbers, PDF Forms, Background Remover, and Exam Kit) run **100% locally in your browser**. Cloud-assisted conversions use HTTPS with automatic temporary file cleanup.
- **Indian Govt Exam & Form Kit (`/exam-form-kit`):** 1-click presets for **GATE, UPSC, SSC, NEET, Indian Passport, and PAN** photos & signatures, exact target-KB compression, Self-Attested stamp maker, and marksheet-to-PDF builder.
- **AI Study Pack (`/ai-summarizer`):** Generate summaries, structured **Exam Revision Notes**, interactive **Flashcards**, **MCQ Quizzes**, and ask follow-up questions on any PDF.
- **1-Click Tool Chaining:** Pass your output PDF directly from one tool to the next (e.g., *Compress → Sign → Protect*) via client-side IndexedDB with zero re-uploads.
- **Global `Ctrl+K` Command Palette:** Jump to any tool instantly using keyboard shortcuts.
- **Installable PWA:** Works offline for local browser tools and can be installed on mobile or desktop.

---

## Available Tools (33+)

| Category | Tools |
| :--- | :--- |
| **Organize & Optimize** | Merge PDF, Split PDF, Organize PDF, Rotate PDF, Compress PDF, Repair PDF, OCR PDF (PDF + Images) |
| **Convert to / from PDF** | Word to PDF, PDF to Word, Excel to PDF, PDF to Excel, PowerPoint to PDF, PDF to PowerPoint, JPG to PDF, PDF to JPG, HTML to PDF, PDF to PDF/A, PDF to Markdown |
| **Edit & Security** | Edit PDF (Click-to-Edit Text), Crop PDF, Sign PDF, Watermark, Page Numbers, PDF Forms, Protect PDF, Unlock PDF, Redact PDF (AI PII Detect), Compare PDF |
| **AI & Workflows** | AI Summarizer & Study Pack, Translate PDF, Scan to PDF, AI Background Remover, Indian Govt Exam & Form Kit |

---

## Tech Stack

- **Framework:** Next.js (Pages Router), React, Tailwind CSS
- **Client-Side Processing:** `pdf-lib`, `react-pdf`, `tesseract.js`, `@imgly/background-removal`, `@mediapipe/tasks-vision`, IndexedDB
- **Cloud & AI:** Vercel Blob, Self-Hosted Converter API (Docker/FastAPI), Groq API, NextAuth (Google OAuth)

---

## Developer

Built by **Suhel Ansari**
- Portfolio: [suhelansari.tech](https://suhelansari.tech)
- LinkedIn: [linkedin.com/in/suhelansari-recgonda](https://www.linkedin.com/in/suhelansari-recgonda/)
- GitHub: [github.com/ansarisuhel4505](https://github.com/ansarisuhel4505)

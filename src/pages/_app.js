import '@/styles/globals.css';
import { useEffect } from 'react';
import Head from 'next/head';
import { SessionProvider } from 'next-auth/react';
import { ThemeProvider } from 'next-themes';
import { useRouter } from 'next/router';

const SITE_URL = 'https://pdftools.suhelansari.tech';
const ERROR_ROUTES = new Set(['/404', '/500', '/_error']);

function getCanonicalUrl(asPath = '/') {
  const pathWithoutQueryOrHash = asPath.split(/[?#]/)[0] || '/';
  const normalizedPath =
    pathWithoutQueryOrHash === '/'
      ? '/'
      : pathWithoutQueryOrHash.replace(/\/+$/, '') || '/';
  return `${SITE_URL}${normalizedPath}`;
}

export default function MyApp({
  Component,
  pageProps: { session, ...pageProps },
}) {
  const router = useRouter();
  const isErrorPage = ERROR_ROUTES.has(router.pathname);
  const canonicalUrl = isErrorPage ? null : getCanonicalUrl(router.asPath);

  // Register offline-first PWA Service Worker
  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      'serviceWorker' in navigator &&
      process.env.NODE_ENV === 'production'
    ) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Ignore registration errors in restricted contexts
      });
    }
  }, []);

  return (
    <SessionProvider session={session}>
      <ThemeProvider
        attribute="class"
        defaultTheme="light"
        enableSystem={false}
      >
        <Head>
          <meta
            name="viewport"
            content="width=device-width, initial-scale=1"
            key="viewport"
          />
          <link rel="manifest" href="/manifest.json" />
          <link rel="icon" href="/favicon.ico" sizes="any" />
          <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
          <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
          <meta name="theme-color" content="#E5322D" />
          <meta name="apple-mobile-web-app-capable" content="yes" />
          <meta name="apple-mobile-web-app-title" content="MasterPdf" />
          {canonicalUrl && (
            <link rel="canonical" href={canonicalUrl} key="canonical" />
          )}
        </Head>

        <Component {...pageProps} />
      </ThemeProvider>
    </SessionProvider>
  );
}

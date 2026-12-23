import '@/styles/globals.css';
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
          <link rel="icon" href="/favicon.ico" sizes="any" />
          <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
          <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
          <meta name="theme-color" content="#E5322D" />
          {canonicalUrl && (
            <link rel="canonical" href={canonicalUrl} key="canonical" />
          )}
        </Head>

        <Component {...pageProps} />
      </ThemeProvider>
    </SessionProvider>
  );
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,

  async redirects() {
    return [
      // 1. Default Vercel domain -> custom domain (Next.js sends 308 Permanent Redirect)
      {
        source: '/:path*',
        has: [
          {
            type: 'host',
            value: 'master-pdf-gray.vercel.app',
          },
        ],
        destination: 'https://pdftools.suhelansari.tech/:path*',
        permanent: true,
      },

      // 2. Old / broken internal links -> actual pages (308 Permanent Redirect)
      {
        source: '/remove-pages',
        destination: '/organize-pdf',
        permanent: true,
      },
      {
        source: '/extract-pages',
        destination: '/split-pdf',
        permanent: true,
      },
      {
        source: '/add-page-numbers',
        destination: '/page-numbers',
        permanent: true,
      },
      {
        source: '/add-watermark',
        destination: '/watermark',
        permanent: true,
      },
      {
        source: '/pdf-to-pdf/a',
        destination: '/pdf-to-pdfa',
        permanent: true,
      },
    ];
  },

  async headers() {
    return [
      // 1. Site-wide headers (baseline security + indexing)
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Robots-Tag',
            value: 'index, follow',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
        ],
      },

      // 2. Override for API routes so they never get indexed
      {
        source: '/api/:path*',
        headers: [
          {
            key: 'X-Robots-Tag',
            value: 'noindex, nofollow',
          },
        ],
      },
    ];
  },
};

export default nextConfig;

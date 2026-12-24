import createNextIntlPlugin from 'next-intl/plugin'

const withNextIntl = createNextIntlPlugin('./i18n/request.ts')

const PUBLIC_HOST = 'kiosk-slides.com'

/** @type {import('next').NextConfig} */
const nextConfig = {
  devIndicators: false,
  reactCompiler: true,
  experimental: {
    agentUpgrade: 'security',
  },
  poweredByHeader: false,
  allowedDevOrigins: ['127.0.0.1'],
  async redirects() {
    if (process.env.VERCEL_ENV !== 'production') return []
    return [
      {
        source: '/:path*',
        missing: [{ type: 'host', value: PUBLIC_HOST }],
        destination: `https://${PUBLIC_HOST}/:path*`,
        permanent: true,
      },
    ]
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000' },
        ],
      },
      {
        source: '/sw.js',
        headers: [{ key: 'Cache-Control', value: 'no-cache' }],
      },
    ]
  },
  outputFileTracingIncludes: {
    '/api/ai-draft': ['./lib/ai-guide.md', './public/example.md'],
  },
  images: {
    unoptimized: true,
  },
}

export default withNextIntl(nextConfig)

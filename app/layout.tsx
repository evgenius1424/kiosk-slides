import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { NextIntlClientProvider } from 'next-intl'
import { getLocale, getMessages, getTranslations } from 'next-intl/server'
import { ServiceWorker } from '@/components/service-worker'
import { AUTHOR } from '@/lib/author'
import { INDEXABLE, SITE_NAME, SITE_URL } from '@/lib/site'
import './globals.css'

const SERVER_ONLY = ['Metadata']

const VERIFICATION: Metadata['verification'] = {
  google: process.env.GOOGLE_SITE_VERIFICATION,
  yandex: process.env.YANDEX_SITE_VERIFICATION,
  other: process.env.BING_SITE_VERIFICATION
    ? { 'msvalidate.01': process.env.BING_SITE_VERIFICATION }
    : undefined,
}

const ICONS: Metadata['icons'] = {
  icon: [
    {
      url: '/icon-light-32x32.png',
      media: '(prefers-color-scheme: light)',
    },
    {
      url: '/icon-dark-32x32.png',
      media: '(prefers-color-scheme: dark)',
    },
    {
      url: '/icon.svg',
      type: 'image/svg+xml',
    },
  ],
  apple: '/apple-icon.png',
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Metadata')
  const title = t('title', { name: SITE_NAME })
  const description = t('description')
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: title, template: t('titleTemplate', { name: SITE_NAME }) },
    description,
    applicationName: SITE_NAME,
    keywords: t.raw('keywords') as string[],
    authors: [{ name: AUTHOR.name, url: AUTHOR.linkedin }],
    creator: AUTHOR.name,
    publisher: AUTHOR.name,
    category: 'productivity',
    classification: t('classification'),
    appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: 'default' },
    formatDetection: { telephone: false, email: false, address: false },
    verification: VERIFICATION,
    openGraph: {
      type: 'website',
      url: '/',
      siteName: SITE_NAME,
      title,
      description,
      locale: t('ogLocale'),
    },
    twitter: { card: 'summary_large_image', title, description },
    robots: INDEXABLE
      ? {
          index: true,
          follow: true,
          googleBot: { 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
        }
      : { index: false, follow: false },
    icons: ICONS,
  }
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#f7f7f8',
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang={await getLocale()} suppressHydrationWarning>
      <body className="antialiased">
        <NextIntlClientProvider messages={clientMessages(await getMessages())}>
          {children}
        </NextIntlClientProvider>
        <ServiceWorker />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}

function clientMessages(messages: Awaited<ReturnType<typeof getMessages>>) {
  return Object.fromEntries(
    Object.entries(messages).filter(([namespace]) => !SERVER_ONLY.includes(namespace)),
  )
}

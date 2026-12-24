import type { Metadata } from 'next'
import { metadataT } from '@/i18n/server'
import { SITE_NAME } from '@/lib/site'

export function pageMetadata({
  path,
  title,
  description,
  type = 'website',
}: {
  path: string
  title: string
  description: string
  type?: 'website' | 'article'
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type,
      url: path,
      siteName: SITE_NAME,
      title,
      description,
      locale: metadataT('ogLocale'),
    },
    twitter: { card: 'summary_large_image', title, description },
  }
}

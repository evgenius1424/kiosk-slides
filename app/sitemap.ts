import type { MetadataRoute } from 'next'
import { EXAMPLES, examplePath } from '@/lib/examples'
import { SITE_URL } from '@/lib/site'

export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', '/examples', ...EXAMPLES.map(examplePath)].map(path => ({
    url: path === '/' ? SITE_URL : `${SITE_URL}${path}`,
  }))
}

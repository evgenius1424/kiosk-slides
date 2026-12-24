import { AUTHOR, REPO_URL } from '@/lib/author'
import { SITE_NAME, SITE_URL } from '@/lib/site'

export const AUTHOR_ID = `${SITE_URL}/#author`
export const WEBSITE_ID = `${SITE_URL}/#website`

export const PERSON = {
  '@type': 'Person',
  '@id': AUTHOR_ID,
  name: AUTHOR.name,
  url: AUTHOR.linkedin,
  sameAs: [AUTHOR.linkedin, AUTHOR.github],
}

export const WEBSITE = {
  '@type': 'WebSite',
  '@id': WEBSITE_ID,
  name: SITE_NAME,
  url: SITE_URL,
  inLanguage: 'en',
  publisher: { '@id': AUTHOR_ID },
}

export const APP = {
  '@type': 'WebApplication',
  '@id': `${SITE_URL}/#app`,
  name: SITE_NAME,
  url: SITE_URL,
  image: `${SITE_URL}/opengraph-image`,
  screenshot:
    'https://raw.githubusercontent.com/evgenius1424/kiosk-slides/main/docs/images/workspace.png',
  applicationCategory: 'BusinessApplication',
  applicationSubCategory: 'Presentation software',
  operatingSystem: 'Any',
  browserRequirements: 'Requires a modern web browser',
  isAccessibleForFree: true,
  license: 'https://opensource.org/licenses/MIT',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  author: { '@id': AUTHOR_ID },
  creator: { '@id': AUTHOR_ID },
  sameAs: [REPO_URL],
}

export function structuredData(...nodes: object[]) {
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': nodes }).replace(
    /</g,
    '\\u003c',
  )
}

export function breadcrumbs(items: { name: string; path: string }[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: `${SITE_URL}${item.path}`,
    })),
  }
}

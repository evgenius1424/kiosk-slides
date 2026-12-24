import type { Metadata } from 'next'
import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { Breadcrumbs, SitePage } from '@/components/site/site-page'
import { SlideView } from '@/components/slide'
import { EXAMPLES, examplePath, readExample } from '@/lib/examples'
import { pageMetadata } from '@/lib/page-metadata'
import { presentationLook } from '@/lib/presentation'
import { SITE_URL } from '@/lib/site'
import { WEBSITE, WEBSITE_ID, breadcrumbs, structuredData } from '@/lib/structured-data'

const PATH = '/examples'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Examples')
  return pageMetadata({ path: PATH, title: t('title'), description: t('description') })
}

export default async function ExamplesPage() {
  const t = await getTranslations('Examples')
  const examples = await Promise.all(
    EXAMPLES.map(async slug => ({ slug, ...(await readExample(slug)) })),
  )
  const faq = t.raw('faq.items') as { question: string; answer: string }[]
  const jsonLd = structuredData(
    {
      '@type': 'CollectionPage',
      '@id': `${SITE_URL}${PATH}`,
      url: `${SITE_URL}${PATH}`,
      name: t('title'),
      description: t('description'),
      isPartOf: { '@id': WEBSITE_ID },
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: examples.map(({ slug }, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          url: `${SITE_URL}${examplePath(slug)}`,
          name: t(`items.${slug}.name`),
        })),
      },
    },
    {
      '@type': 'FAQPage',
      mainEntity: faq.map(item => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: { '@type': 'Answer', text: item.answer },
      })),
    },
    breadcrumbs([
      { name: t('home'), path: '/' },
      { name: t('title'), path: PATH },
    ]),
    WEBSITE,
  )
  return (
    <SitePage jsonLd={jsonLd}>
      <Breadcrumbs items={[{ name: t('home'), href: '/' }, { name: t('title') }]} />
      <h1>{t('heading')}</h1>
      <p className="site-intro">{t('intro')}</p>
      <ul className="example-grid">
        {examples.map(({ slug, presentation }) => (
          <li key={slug}>
            <Link href={examplePath(slug)} className="example-card">
              <span className="example-thumb">
                <SlideView
                  slide={presentation.slides[0]}
                  theme={presentation.theme}
                  accent={presentation.tone}
                  look={presentationLook(presentation)}
                  miniature
                />
              </span>
              <span className="example-name">{t(`items.${slug}.name`)}</span>
              <span className="example-meta">
                {t('slides', { count: presentation.slides.length })}
              </span>
              <span className="example-description">{t(`items.${slug}.description`)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <section className="site-faq" aria-labelledby="faq-title">
        <h2 id="faq-title">{t('faq.title')}</h2>
        <dl>
          {faq.map(item => (
            <div key={item.question}>
              <dt>{item.question}</dt>
              <dd>{item.answer}</dd>
            </div>
          ))}
        </dl>
      </section>
    </SitePage>
  )
}

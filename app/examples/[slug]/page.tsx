import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { Breadcrumbs, SitePage } from '@/components/site/site-page'
import { SlideView } from '@/components/slide'
import { EXAMPLES, examplePath, exampleSourcePath, isExample, readExample } from '@/lib/examples'
import { pageMetadata } from '@/lib/page-metadata'
import { presentationLook } from '@/lib/presentation'
import { SITE_URL } from '@/lib/site'
import { AUTHOR_ID, WEBSITE_ID, breadcrumbs, structuredData } from '@/lib/structured-data'

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false

export function generateStaticParams() {
  return EXAMPLES.map(slug => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  if (!isExample(slug)) return {}
  const t = await getTranslations('Examples')
  return pageMetadata({
    path: examplePath(slug),
    title: t('pageTitle', { name: t(`items.${slug}.name`) }),
    description: t(`items.${slug}.description`),
    type: 'article',
  })
}

export default async function ExamplePage({ params }: Props) {
  const { slug } = await params
  if (!isExample(slug)) notFound()
  const t = await getTranslations('Examples')
  const { source, presentation, openUrl } = await readExample(slug)
  const look = presentationLook(presentation)
  const name = t(`items.${slug}.name`)
  const title = t('pageTitle', { name })
  const url = `${SITE_URL}${examplePath(slug)}`
  const jsonLd = structuredData(
    {
      '@type': 'PresentationDigitalDocument',
      '@id': url,
      url,
      name: title,
      description: t(`items.${slug}.description`),
      inLanguage: look.language,
      encodingFormat: 'text/markdown',
      contentUrl: `${SITE_URL}${exampleSourcePath(slug)}`,
      image: `${url}/opengraph-image`,
      isAccessibleForFree: true,
      license: 'https://opensource.org/licenses/MIT',
      author: { '@id': AUTHOR_ID },
      isPartOf: { '@id': WEBSITE_ID },
      hasPart: presentation.slides.map((slide, i) => ({
        '@type': 'CreativeWork',
        position: i + 1,
        name: slide.heading.map(part => part.text).join(''),
      })),
    },
    breadcrumbs([
      { name: t('home'), path: '/' },
      { name: t('title'), path: '/examples' },
      { name, path: examplePath(slug) },
    ]),
  )
  const others = EXAMPLES.filter(other => other !== slug)
  return (
    <SitePage jsonLd={jsonLd}>
      <Breadcrumbs
        items={[{ name: t('home'), href: '/' }, { name: t('title'), href: '/examples' }, { name }]}
      />
      <h1>{title}</h1>
      <p className="site-intro">{t(`items.${slug}.description`)}</p>
      <div className="site-actions">
        <a href={openUrl} className="btn primary">
          {t('open')}
        </a>
        <a href="/" className="btn">
          {t('make')}
        </a>
      </div>
      <section aria-labelledby="slides-title">
        <h2 id="slides-title" className="site-subheading">
          {t('slidesHeading')} · {t('slides', { count: presentation.slides.length })}
        </h2>
        <ol className="example-slides">
          {presentation.slides.map((slide, i) => (
            <li key={i} className="example-slide">
              <SlideView
                slide={slide}
                theme={presentation.theme}
                accent={presentation.tone}
                look={look}
              />
            </li>
          ))}
        </ol>
      </section>
      <details className="example-source">
        <summary>{t('source')}</summary>
        <p>{t('sourceHint')}</p>
        <pre>{source}</pre>
      </details>
      <section aria-labelledby="more-title">
        <h2 id="more-title" className="site-subheading">
          {t('more')}
        </h2>
        <ul className="example-links">
          {others.map(other => (
            <li key={other}>
              <Link href={examplePath(other)}>{t(`items.${other}.name`)}</Link>
            </li>
          ))}
        </ul>
      </section>
    </SitePage>
  )
}

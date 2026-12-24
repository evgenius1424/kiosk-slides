import { Layers2 } from 'lucide-react'
import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { REPO_URL } from '@/lib/author'
import { siteFontFaces } from '@/lib/presentation'
import { slideStyles } from '@/lib/slide-styles'

export async function SitePage({
  jsonLd,
  children,
}: {
  jsonLd: string
  children: React.ReactNode
}) {
  const t = await getTranslations('Examples')
  return (
    <div className="site-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <style>{siteFontFaces(file => `/fonts/${file}`) + slideStyles}</style>
      <header className="site-header">
        <a href="/" className="brand">
          <span className="brand-icon">
            <Layers2 size={19} strokeWidth={2.2} />
          </span>
          <span>
            Kiosk<span className="brand-light">Slides</span>
          </span>
        </a>
        <a href="/" className="btn primary">
          {t('make')}
        </a>
      </header>
      <main className="site-main">{children}</main>
      <footer className="site-footer">
        <p>{t('footer')}</p>
        <nav>
          <a href="/">{t('make')}</a>
          <Link href="/examples">{t('all')}</Link>
          <a href={REPO_URL}>{t('code')}</a>
        </nav>
      </footer>
    </div>
  )
}

export async function Breadcrumbs({ items }: { items: { name: string; href?: string }[] }) {
  const t = await getTranslations('Examples')
  return (
    <nav className="site-breadcrumbs" aria-label={t('breadcrumb')}>
      <ol>
        {items.map(item => (
          <li key={item.name}>
            {item.href ? (
              <a href={item.href}>{item.name}</a>
            ) : (
              <span aria-current="page">{item.name}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

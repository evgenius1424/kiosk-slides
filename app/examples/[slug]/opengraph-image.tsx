import { ImageResponse } from 'next/og'
import { createTranslator } from 'next-intl'
import { defaultLocale } from '@/i18n/config'
import { EXAMPLES, isExample } from '@/lib/examples'
import messages from '@/messages/en.json'

export const alt = 'Presentation example'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

const t = createTranslator({ locale: defaultLocale, messages, namespace: 'Examples' })

export function generateStaticParams() {
  return EXAMPLES.map(slug => ({ slug }))
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const name = isExample(slug) ? t(`items.${slug}.name`) : t('title')
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 80,
        background: 'radial-gradient(circle at 20% 0%, #3a3a42 0%, #141417 70%)',
        color: '#f5f6f3',
      }}
    >
      <div style={{ display: 'flex', fontSize: 34, fontWeight: 700, letterSpacing: -1 }}>
        kiosk<span style={{ color: '#9676ac' }}>.</span>
      </div>
      <div
        style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.04, letterSpacing: -4 }}
      >
        <span style={{ fontSize: 96, fontWeight: 700 }}>{name}</span>
        <span style={{ fontSize: 96, fontWeight: 700, color: '#b9a0ca' }}>{t('ogHighlight')}</span>
      </div>
      <div style={{ display: 'flex', fontSize: 32, color: '#b8b8c0' }}>{t('ogFooter')}</div>
    </div>,
    size,
  )
}

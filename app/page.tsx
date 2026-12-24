import { readFile } from 'node:fs/promises'
import path from 'node:path'
import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { KioskWorkspace } from '@/components/workspace/kiosk-workspace'
import { AI_DRAFT_ENABLED } from '@/lib/ai-draft/server'
import { fontPreloadScript } from '@/lib/font-preload'
import { copyPrompt, slideCopyPrompt } from '@/lib/chat-prompt'
import { siteFontFaces } from '@/lib/presentation'
import { SITE_URL } from '@/lib/site'
import { APP, PERSON, WEBSITE, structuredData } from '@/lib/structured-data'
import { slideStyles } from '@/lib/slide-styles'
import { startBootScript } from '@/lib/start-boot'

const SKILL_INSTALL = process.env.SKILL_INSTALL
  ? process.env.SKILL_INSTALL === 'on'
  : process.env.VERCEL_ENV !== 'production'

const SLIDE_AI = process.env.SLIDE_AI === 'on'

export const metadata: Metadata = {
  alternates: {
    canonical: '/',
    types: { 'text/plain': [{ url: '/llms.txt', title: 'llms.txt' }] },
  },
}

export default async function Page() {
  const [example, prompt, slidePrompt, t] = await Promise.all([
    readFile(path.join(process.cwd(), 'public/example.md'), 'utf8'),
    copyPrompt(),
    SLIDE_AI ? slideCopyPrompt() : '',
    getTranslations('Metadata'),
  ])
  const jsonLd = structuredData(
    {
      ...APP,
      description: t('description'),
      featureList: t.raw('features'),
      keywords: (t.raw('keywords') as string[]).join(', '),
    },
    WEBSITE,
    PERSON,
  )
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <script dangerouslySetInnerHTML={{ __html: `${startBootScript()};${fontPreloadScript()}` }} />
      <style>{siteFontFaces(file => `/fonts/${file}`) + slideStyles}</style>
      <KioskWorkspace
        example={example}
        prompt={prompt}
        slidePrompt={slidePrompt}
        site={SITE_URL}
        skillInstall={SKILL_INSTALL}
        slideAi={SLIDE_AI}
        freeDraft={AI_DRAFT_ENABLED}
      />
    </>
  )
}

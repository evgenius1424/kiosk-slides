import { createTranslator } from 'next-intl'
import { defaultLocale } from '@/i18n/config'
import { metadataT } from '@/i18n/server'
import { REPO_URL } from '@/lib/author'
import { EXAMPLES, examplePath, exampleSourcePath } from '@/lib/examples'
import { SITE_NAME, SITE_URL } from '@/lib/site'
import messages from '@/messages/en.json'

const t = createTranslator({ locale: defaultLocale, messages, namespace: 'Examples' })

export function llmsText() {
  const examples = EXAMPLES.map(
    slug =>
      `- [${t(`items.${slug}.name`)}](${SITE_URL}${examplePath(slug)}): ${t(`items.${slug}.description`)} Plain text: ${SITE_URL}${exampleSourcePath(slug)}`,
  )
  const faq = (t.raw('faq.items') as { question: string; answer: string }[]).map(
    item => `- ${item.question} ${item.answer}`,
  )
  return `# ${SITE_NAME}

> ${metadataT('description')}

${SITE_NAME} is a free, open-source website that turns a short Markdown file into big, readable HTML slides. People describe their talk to AI, get a finished presentation back, and present it in the browser, download it as one web page or a PDF, or share it with a link. Presentations are saved only in the browser.

## Make a presentation

- [${SITE_NAME}](${SITE_URL}): describe a talk and get slides, or paste Markdown written by any AI.
- [Presentation format](${REPO_URL}/blob/main/FORMAT.md): the full Markdown format, with every widget and setting.
- [Agent skill](${REPO_URL}#install-the-skill): lets an AI agent write and render ${SITE_NAME} presentations without the site.

## Examples

- [All examples](${SITE_URL}/examples)
${examples.join('\n')}

## Questions

${faq.join('\n')}

## Optional

- [Source code](${REPO_URL}): MIT license.
`
}

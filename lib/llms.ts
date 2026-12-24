import { metadataT } from '@/i18n/server'
import { REPO_URL } from '@/lib/author'
import { SITE_NAME, SITE_URL } from '@/lib/site'

export function llmsText() {
  const features = (metadataT.raw('features') as string[]).map(feature => `- ${feature}`)
  return `# ${SITE_NAME}

> ${metadataT('description')}

${SITE_NAME} is a free, open-source website that turns a short Markdown file into big, readable HTML slides. People describe their talk to AI, get a finished presentation back, and present it in the browser, download it as one web page or a PDF, or share it with a link. There is no account, and presentations are saved only in the browser.

## Make a presentation

- [${SITE_NAME}](${SITE_URL}): describe a talk and get slides, or paste Markdown written by any AI.
- [Presentation format](${REPO_URL}/blob/main/FORMAT.md): the full Markdown format, with every widget and setting.
- [Agent skill](${REPO_URL}#install-the-skill): lets an AI agent write and render ${SITE_NAME} presentations without the site.

## Features

${features.join('\n')}

## Optional

- [Source code](${REPO_URL}): MIT license.
`
}

import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { deflateRawSync } from 'node:zlib'
import { parsePresentation } from '@/lib/presentation'
import { encodeShare, SHARE_PREFIX } from '@/lib/share'

export const EXAMPLES = [
  'product-launch',
  'quarterly-review',
  'team-onboarding',
  'class-lesson',
] as const

export type ExampleSlug = (typeof EXAMPLES)[number]

export function isExample(slug: string): slug is ExampleSlug {
  return (EXAMPLES as readonly string[]).includes(slug)
}

export function examplePath(slug: ExampleSlug) {
  return `/examples/${slug}`
}

export function exampleSourcePath(slug: ExampleSlug) {
  return `/examples/${slug}.md`
}

export async function readExample(slug: ExampleSlug) {
  const source = await readFile(path.join(process.cwd(), 'public', exampleSourcePath(slug)), 'utf8')
  const share = await encodeShare(source, bytes => deflateRawSync(bytes))
  return {
    source,
    presentation: parsePresentation(source),
    openUrl: `/${SHARE_PREFIX}${share}`,
  }
}

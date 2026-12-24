import { describe, expect, it } from 'vitest'
import { EXAMPLES, readExample } from '@/lib/examples'
import { decodeShare } from '@/lib/share'
import { formatPresentation, reviewPresentation } from '@/lib/presentation'

describe('examples', () => {
  it.each(EXAMPLES)('%s is a clean, finished presentation', async slug => {
    const { source, presentation } = await readExample(slug)
    expect(formatPresentation(source)).toBe(source)
    expect(reviewPresentation(presentation)).toEqual([])
  })

  it.each(EXAMPLES)('%s opens as a share link', async slug => {
    const { source, openUrl } = await readExample(slug)
    expect(await decodeShare(openUrl.replace('/#s=', ''))).toBe(source)
  })
})

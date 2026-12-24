import { Fragment, type ReactNode } from 'react'
import type { PhrasingContent, RootContent } from 'mdast'
import { remark } from 'remark'
import remarkGfm from 'remark-gfm'

export function Inline({ text }: { text: string }) {
  const blocks = parsed(text)
  if (!blocks.every(block => block.type === 'paragraph')) return text
  return blocks.map((block, i) => (
    <Fragment key={i}>
      {i > 0 && '\n\n'}
      {phrasing(block)}
    </Fragment>
  ))
}

const markdown = remark().use(remarkGfm)
const parsedText = new Map<string, RootContent[]>()
const PARSED_TEXT_KEPT = 500

function parsed(text: string) {
  const known = parsedText.get(text)
  if (known) return known
  const blocks = markdown.parse(text).children
  if (parsedText.size >= PARSED_TEXT_KEPT) parsedText.clear()
  parsedText.set(text, blocks)
  return blocks
}

function phrasing(node: RootContent): ReactNode {
  const children = 'children' in node ? (node.children as PhrasingContent[]) : []
  const inner = children.map((child, i) => <Fragment key={i}>{phrasing(child)}</Fragment>)
  switch (node.type) {
    case 'text':
      return node.value
    case 'inlineCode':
      return <code>{node.value}</code>
    case 'break':
      return '\n'
    case 'strong':
      return <strong>{inner}</strong>
    case 'emphasis':
      return <em>{inner}</em>
    case 'delete':
      return <s>{inner}</s>
    case 'link':
      if (!/^(https?:|mailto:)/i.test(node.url)) return inner
      return (
        <a href={node.url} target="_blank" rel="noopener noreferrer">
          {inner}
        </a>
      )
    default:
      return inner
  }
}

'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'
import { useTranslations } from 'next-intl'
import {
  ArrowDown,
  ArrowUp,
  Copy,
  CopyPlus,
  Heading1,
  Minimize2,
  PieChart,
  Plus,
  Shuffle,
  SplitSquareHorizontal,
  Trash2,
  X,
} from 'lucide-react'
import { RequestError, changeSlide, fetchModels, fetchStatus, type ChatGPTModel } from '@/lib/chat'
import {
  formatPresentation,
  parsePresentation,
  replaceSlide,
  slideLines,
  slideSource,
} from '@/lib/presentation'
import {
  SLIDE_ACTIONS,
  extractSlides,
  slideCopyRequest,
  type SlideAction,
} from '@/lib/slide-actions'
import { preferredModel } from './use-chatgpt'

export type SlideChange = { source: string; index: number; count: number }
type Job = { action: SlideAction; index: number; original: string; target: string; source: string }

const ICONS = {
  shorter: Minimize2,
  visual: PieChart,
  split: SplitSquareHorizontal,
  headline: Heading1,
  widget: Shuffle,
} satisfies Record<SlideAction, unknown>

export function useSlideActions({
  prompt,
  sourceRef,
  targetRef,
  onChange,
  onNotice,
}: {
  prompt: string
  sourceRef: RefObject<string>
  targetRef: RefObject<string | null>
  onChange: (change: SlideChange) => void
  onNotice: (message: string) => void
}) {
  const t = useTranslations('SlideActions')
  const [working, setWorking] = useState<Job | null>(null)
  const [pasting, setPasting] = useState<(Job & { prompt: string }) | null>(null)
  const modelsRef = useRef<ChatGPTModel[] | null>(null)
  const activeJob = useRef<Job | null>(null)
  const apply = (job: Job, markdown: string) => {
    if (targetRef.current !== job.target) return t('moved')
    const source = sourceRef.current
    const at = findSlide(source, job)
    if (at < 0) return t('moved')
    const next = replaceSlide(source, at, tidySlides(markdown))
    try {
      const count = parsePresentation(next).slides.length - slideLines(source).length + 1
      onChange({ source: next, index: at, count })
      return ''
    } catch (err) {
      return (err as Error).message
    }
  }
  const run = async (action: SlideAction, index: number) => {
    const target = targetRef.current
    if (activeJob.current || !target) return
    const source = sourceRef.current
    const job = { action, index, original: slideSource(source, index), target, source }
    activeJob.current = job
    setWorking(job)
    try {
      const model = await aiModel(modelsRef)
      if (targetRef.current !== target) return onNotice(t('moved'))
      if (!model) {
        const text = slideCopyRequest(prompt, action, source, index)
        setPasting({ ...job, prompt: text })
        try {
          await navigator.clipboard.writeText(text)
          onNotice(t('copied'))
        } catch {
          onNotice(t('copyFailed'))
        }
        return
      }
      const error = apply(job, await changeSlide({ action, source, index, model }))
      if (error) onNotice(error)
    } catch (err) {
      onNotice(
        err instanceof RequestError
          ? err.message || t('failed')
          : err instanceof TypeError
            ? t('offline')
            : (err as Error).message || t('failed'),
      )
    } finally {
      activeJob.current = null
      setWorking(null)
    }
  }
  const paste = (text: string) => {
    if (!pasting) return ''
    const markdown = extractSlides(text)
    if (!markdown) return t('paste.empty')
    const error = apply(pasting, markdown)
    if (!error) setPasting(null)
    return error
  }
  return { working, pasting, run, paste, cancel: () => setPasting(null) }
}

export function SlideActionBar({
  disabled,
  working,
  onAction,
}: {
  disabled: boolean
  working: boolean
  onAction: (action: SlideAction) => void
}) {
  const t = useTranslations('SlideActions')
  return (
    <div className="slide-actions" role="toolbar" aria-label={t('label')}>
      {SLIDE_ACTIONS.map(action => {
        const Icon = ICONS[action]
        return (
          <button
            key={action}
            className="btn"
            title={t(`actions.${action}.hint`)}
            disabled={disabled || working}
            onClick={() => onAction(action)}
          >
            <Icon size={14} />
            {t(`actions.${action}.name`)}
          </button>
        )
      })}
    </div>
  )
}

export function SlideActionMenu({
  at,
  onAction,
  count,
  onAdd,
  onDuplicate,
  onMove,
  onDelete,
  onClose,
}: {
  at: { x: number; y: number; index: number }
  count: number
  onAction?: (action: SlideAction, index: number) => void
  onAdd: (index: number) => void
  onDuplicate: (index: number) => void
  onMove: (from: number, to: number) => void
  onDelete?: (index: number) => void
  onClose: () => void
}) {
  const t = useTranslations('SlideActions')
  const menuRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    menuRef.current?.querySelector<HTMLElement>('button')?.focus()
    const outside = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) onClose()
    }
    const keys = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onClose()
      }
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
      event.preventDefault()
      const items = [...(menuRef.current?.querySelectorAll<HTMLElement>('button') ?? [])]
      const now = items.indexOf(document.activeElement as HTMLElement)
      items[(now + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', keys, true)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', keys, true)
    }
  }, [onClose])
  return (
    <div
      ref={menuRef}
      className="slide-menu"
      role="menu"
      aria-label={t('menu', { number: at.index + 1 })}
      style={{ left: at.x, top: at.y }}
    >
      {onAction && (
        <>
          {SLIDE_ACTIONS.map(action => {
            const Icon = ICONS[action]
            return (
              <button
                key={action}
                role="menuitem"
                title={t(`actions.${action}.hint`)}
                onClick={() => {
                  onClose()
                  onAction(action, at.index)
                }}
              >
                <Icon size={14} />
                {t(`actions.${action}.name`)}
              </button>
            )
          })}
          <hr />
        </>
      )}
      <button
        role="menuitem"
        onClick={() => {
          onClose()
          onAdd(at.index)
        }}
      >
        <Plus size={14} />
        {t('add')}
      </button>
      <button
        role="menuitem"
        onClick={() => {
          onClose()
          onDuplicate(at.index)
        }}
      >
        <CopyPlus size={14} />
        {t('duplicate')}
      </button>
      {at.index > 0 && (
        <button
          role="menuitem"
          onClick={() => {
            onClose()
            onMove(at.index, at.index - 1)
          }}
        >
          <ArrowUp size={14} />
          {t('moveUp')}
        </button>
      )}
      {at.index < count - 1 && (
        <button
          role="menuitem"
          onClick={() => {
            onClose()
            onMove(at.index, at.index + 1)
          }}
        >
          <ArrowDown size={14} />
          {t('moveDown')}
        </button>
      )}
      {onDelete && (
        <button
          role="menuitem"
          onClick={() => {
            onClose()
            onDelete(at.index)
          }}
        >
          <Trash2 size={14} />
          {t('delete')}
        </button>
      )}
    </div>
  )
}

export function SlidePasteDialog({
  prompt,
  onPaste,
  onCopied,
  onClose,
}: {
  prompt: string | null
  onPaste: (text: string) => string
  onCopied: () => void
  onClose: () => void
}) {
  const t = useTranslations('SlideActions.paste')
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    if (prompt === null) return dialogRef.current?.close()
    setText('')
    setError('')
    dialogRef.current?.showModal()
  }, [prompt])
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(prompt ?? '')
      onCopied()
    } catch {}
  }
  return (
    <dialog
      ref={dialogRef}
      className="workspace-dialog slide-paste"
      aria-labelledby="slide-paste-title"
      onCancel={onClose}
      onClick={e => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="dialog-heading">
        <h2 id="slide-paste-title">{t('title')}</h2>
        <button className="icon-btn" aria-label={t('close')} onClick={onClose}>
          <X size={18} />
        </button>
      </div>
      <p>{t('body')}</p>
      <form
        onSubmit={e => {
          e.preventDefault()
          setError(onPaste(text))
        }}
      >
        <textarea
          aria-label={t('label')}
          aria-invalid={!!error}
          value={text}
          rows={8}
          spellCheck={false}
          autoFocus
          onChange={e => {
            setText(e.target.value)
            setError('')
          }}
        />
        {error && (
          <p className="slide-paste-error" role="alert">
            {error}
          </p>
        )}
        <div className="slide-paste-actions">
          <button type="button" className="btn" onClick={copy}>
            <Copy size={14} />
            {t('copyAgain')}
          </button>
          <button type="submit" className="btn primary" disabled={!text.trim()}>
            {t('replace')}
          </button>
        </div>
      </form>
      <details className="format-details">
        <summary>{t('showPrompt')}</summary>
        <pre>{prompt}</pre>
      </details>
    </dialog>
  )
}

async function aiModel(cache: RefObject<ChatGPTModel[] | null>) {
  try {
    const status = await fetchStatus()
    if (!status.available || !status.connected || !status.planUsage) return ''
    cache.current ??= await fetchModels()
    return preferredModel(cache.current)
  } catch {
    return ''
  }
}

function findSlide(source: string, job: Job) {
  if (source === job.source) return job.index
  const matches = (text: string) =>
    slideLines(text).flatMap((_, i) => (slideSource(text, i) === job.original ? [i] : []))
  const before = matches(job.source)
  const after = matches(source)
  // After edits, identical slides cannot be distinguished reliably.
  return before.length === 1 && after.length === 1 ? after[0] : -1
}

function tidySlides(markdown: string) {
  return formatPresentation(`${markdown}\n`).trim()
}

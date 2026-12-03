'use client'

import { useEffect, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { ArrowDownToLine, Copy, X } from 'lucide-react'
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from '@ui-sdk/react/dialog'
import { shareLink, type ShareLink } from '@/lib/share'

export function SharePanel({
  open,
  source,
  site,
  onClose,
  onCopied,
  onDownload,
}: {
  open: boolean
  source: string
  site: string
  onClose: () => void
  onCopied: () => void
  onDownload: () => void
}) {
  const t = useTranslations('Share')
  const inputRef = useRef<HTMLInputElement>(null)
  const [link, setLink] = useState<{ source: string; result: ShareLink } | null>(null)
  const ready = link?.source === source ? link.result : null
  useEffect(() => {
    if (!open) return
    let active = true
    shareLink(source, site)
      .then(result => active && setLink({ source, result }))
      .catch(() => active && setLink({ source, result: { tooBig: true } }))
    return () => {
      active = false
    }
  }, [open, source, site])
  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url)
      onCopied()
    } catch {
      inputRef.current?.select()
    }
  }
  return (
    <Dialog open={open} presentation="auto" onOpenChange={next => !next && onClose()}>
      <DialogBackdrop className="sdk-backdrop" />
      <DialogContent className="sdk-dialog share-dialog">
        <div className="dialog-heading">
          <DialogTitle>{t('title')}</DialogTitle>
          <DialogClose className="icon-btn" aria-label={t('close')}>
            <X size={18} />
          </DialogClose>
        </div>
        {!ready ? (
          <p role="status">{t('making')}</p>
        ) : 'url' in ready ? (
          <>
            <div className="share-link">
              <input
                ref={inputRef}
                readOnly
                aria-label={t('link')}
                value={ready.url}
                onFocus={e => e.target.select()}
              />
              <button className="btn primary" onClick={() => copy(ready.url)}>
                <Copy size={14} />
                {t('copy')}
              </button>
            </div>
            <p className="share-note">{t('private')}</p>
          </>
        ) : (
          <>
            <p>{t('tooBig')}</p>
            <button className="btn primary" onClick={onDownload}>
              <ArrowDownToLine size={15} />
              {t('download')}
            </button>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

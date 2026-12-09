'use client'

import { useEffect, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Check, ChevronDown, Pencil, Plus, Trash2 } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  createConfirm,
} from '@ui-sdk/react/alert-dialog'
import type { SavedPresentation } from '@/lib/presentations'

type Props = {
  items: SavedPresentation[]
  current: SavedPresentation
  onOpen: (id: string) => void
  onCreate: () => void
  onRename: (id: string, name: string) => void
  onDelete: (id: string) => void
}

export function PresentationMenu({ items, current, onOpen, onCreate, onRename, onDelete }: Props) {
  const t = useTranslations('PresentationMenu')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const [confirmDelete] = useState(() => createConfirm<{ name: string }>())
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const openedByKeyboard = useRef(false)
  const sorted = [...items].sort((a, b) => b.updatedAt - a.updatedAt)
  const close = () => {
    setOpen(false)
    setEditing(null)
  }
  useEffect(() => {
    if (open && openedByKeyboard.current)
      rootRef.current?.querySelector<HTMLElement>('.presentation-item')?.focus()
  }, [open])
  useEffect(() => {
    if (!open) return
    const outside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) close()
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !editing) {
        close()
        buttonRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open, editing])
  return (
    <div className="presentation-menu" ref={rootRef}>
      <button
        ref={buttonRef}
        className="presentation-selector"
        aria-label={current.name}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={event => {
          openedByKeyboard.current = event.detail === 0
          if (open) close()
          else setOpen(true)
        }}
      >
        <span>{current.name}</span>
        <ChevronDown size={14} />
      </button>
      {open && (
        <div className="presentation-popover" role="dialog" aria-label={t('title')}>
          <div className="presentation-popover-heading">
            {t('title')} <span>{t('savedHere')}</span>
          </div>
          <ul>
            {sorted.map(item => (
              <li key={item.id} className={item.id === current.id ? 'selected' : ''}>
                {editing === item.id ? (
                  <RenameField
                    name={item.name}
                    onDone={name => {
                      if (name) onRename(item.id, name)
                      setEditing(null)
                    }}
                  />
                ) : (
                  <button
                    className="presentation-item"
                    onClick={() => {
                      onOpen(item.id)
                      close()
                    }}
                    onDoubleClick={() => setEditing(item.id)}
                  >
                    <span>{item.name}</span>
                    {item.id === current.id && <Check size={14} />}
                  </button>
                )}
                {editing !== item.id && (
                  <button
                    className="icon-btn"
                    aria-label={t('renameItem', { name: item.name })}
                    title={t('rename')}
                    onClick={() => setEditing(item.id)}
                  >
                    <Pencil size={13} />
                  </button>
                )}
                {editing !== item.id && (
                  <button
                    className="icon-btn"
                    aria-label={t('deleteItem', { name: item.name })}
                    title={t('delete')}
                    onClick={async () => {
                      close()
                      if (await confirmDelete({ name: item.name })) onDelete(item.id)
                    }}
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </li>
            ))}
          </ul>
          <button
            className="presentation-new"
            onClick={() => {
              onCreate()
              close()
            }}
          >
            <Plus size={15} />
            {t('new')}
          </button>
        </div>
      )}
      <AlertDialog controller={confirmDelete.controller}>
        <AlertDialogBackdrop className="sdk-backdrop" />
        <AlertDialogContent<{ name: string }>
          className="sdk-dialog confirm-dialog"
          finalFocus={() => buttonRef.current}
        >
          {state => (
            <>
              <AlertDialogTitle>
                {t('confirmDelete', { name: state.payload?.name ?? '' })}
              </AlertDialogTitle>
              <AlertDialogDescription>{t('confirmDeleteNote')}</AlertDialogDescription>
              <div className="confirm-actions">
                <AlertDialogClose className="btn">{t('cancel')}</AlertDialogClose>
                <AlertDialogClose className="btn danger" value="confirm">
                  {t('delete')}
                </AlertDialogClose>
              </div>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function RenameField({ name, onDone }: { name: string; onDone: (name: string) => void }) {
  const t = useTranslations('PresentationMenu')
  const [value, setValue] = useState(name)
  const done = useRef(false)
  const finish = (next: string) => {
    if (done.current) return
    done.current = true
    onDone(next.trim())
  }
  return (
    <input
      className="presentation-rename"
      aria-label={t('nameField')}
      value={value}
      maxLength={80}
      autoFocus
      onFocus={e => e.target.select()}
      onChange={e => setValue(e.target.value)}
      onBlur={() => finish(value)}
      onKeyDown={e => {
        if (e.key === 'Enter') {
          e.preventDefault()
          finish(value)
        }
        if (e.key === 'Escape') {
          e.preventDefault()
          e.stopPropagation()
          finish('')
        }
      }}
    />
  )
}

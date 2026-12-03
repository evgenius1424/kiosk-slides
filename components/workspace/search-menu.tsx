'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import {
  Code2,
  FileText,
  Globe,
  Keyboard,
  Monitor,
  Play,
  Plus,
  Presentation as PresentationIcon,
  Search,
  Settings2,
  Share2,
  Sparkles,
  SquarePlus,
  type LucideIcon,
} from 'lucide-react'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandItemIcon,
  CommandItemText,
  CommandList,
  CommandShortcut,
} from '@ui-sdk/react/command'
import {
  createDialogController,
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogTitle,
} from '@ui-sdk/react/dialog'
import type { Slide } from '@/lib/presentation'
import { slideTitle } from '@/lib/player'
import type { SavedPresentation } from '@/lib/presentations'
import type { DownloadFormat } from '../download-menu'
import type { Tab } from './workspace-header'

export type SearchController = ReturnType<typeof createDialogController<unknown, unknown>>

export type SearchActions = {
  onCreate: () => void
  onAddSlide: () => void
  onPresent: () => void
  onTab: (tab: Tab) => void
  onSettings: () => void
  onShare: () => void
  onDownload: (format: DownloadFormat) => void
  onHelp: () => void
  onSlide: (index: number) => void
  onOpen: (id: string) => void
}

export function useSearchController() {
  const [controller] = useState(() => createDialogController<unknown, unknown>())
  return controller
}

export function SearchMenu({
  controller,
  onOpenChange,
  slides,
  at,
  presentations,
  currentId,
  readOnly,
  actions,
}: {
  controller: SearchController
  onOpenChange: (open: boolean) => void
  slides: Slide[]
  at: number
  presentations: SavedPresentation[]
  currentId: string
  readOnly: boolean
  actions: SearchActions
}) {
  const t = useTranslations('Search')
  const tw = useTranslations('Workspace')
  const hasSlides = slides.length > 0
  const items: Item[] = [
    { key: 'present', Icon: Play, run: actions.onPresent, hidden: !hasSlides },
    { key: 'preview', Icon: Monitor, run: () => actions.onTab('preview') },
    { key: 'edit', Icon: Code2, run: () => actions.onTab('markdown'), hidden: readOnly },
    { key: 'ask', Icon: Sparkles, run: () => actions.onTab('chat'), hidden: readOnly },
    { key: 'addSlide', Icon: SquarePlus, run: actions.onAddSlide, hidden: readOnly },
    { key: 'create', Icon: Plus, run: actions.onCreate, hidden: readOnly },
    { key: 'settings', Icon: Settings2, run: actions.onSettings, hidden: readOnly },
    { key: 'share', Icon: Share2, run: actions.onShare, hidden: readOnly || !hasSlides },
    {
      key: 'downloadHtml',
      Icon: Globe,
      run: () => actions.onDownload('html'),
      hidden: readOnly || !hasSlides,
    },
    {
      key: 'downloadPdf',
      Icon: FileText,
      run: () => actions.onDownload('pdf'),
      hidden: readOnly || !hasSlides,
    },
    { key: 'help', Icon: Keyboard, run: actions.onHelp },
  ]
  const shown = items.filter(item => !item.hidden)
  const others = readOnly
    ? []
    : [...presentations]
        .filter(item => item.id !== currentId)
        .sort((a, b) => b.updatedAt - a.updatedAt)
  const run = (value: string) => {
    controller.close()
    const [kind, id] = splitValue(value)
    if (kind === 'slide') actions.onSlide(Number(id))
    if (kind === 'open') actions.onOpen(id)
    if (kind === 'action') shown.find(item => item.key === id)?.run()
  }
  return (
    <Dialog controller={controller} presentation="auto" onOpenChange={onOpenChange}>
      <DialogBackdrop className="sdk-backdrop" />
      <DialogContent className="sdk-dialog search-dialog">
        <DialogTitle className="sr-only">{t('title')}</DialogTitle>
        <Command className="search" onAction={run} loop>
          <div className="search-field">
            <Search size={16} aria-hidden="true" />
            <CommandInput aria-label={t('title')} placeholder={t('placeholder')} />
          </div>
          <CommandEmpty className="search-empty">{t('empty')}</CommandEmpty>
          <CommandList className="search-list">
            {hasSlides && (
              <CommandGroup>
                <CommandGroupLabel className="search-group">{t('slides')}</CommandGroupLabel>
                {slides.map((slide, i) => {
                  const title = slideTitle(slide) || tw('sidebar.untitledSlide', { number: i + 1 })
                  return (
                    <CommandItem
                      key={i}
                      className="search-item"
                      value={`slide:${i}`}
                      label={title}
                      keywords={[String(i + 1)]}
                    >
                      <span className="search-number">{i + 1}</span>
                      <CommandItemText>{title}</CommandItemText>
                      {i === at && <span className="search-hint">{t('current')}</span>}
                    </CommandItem>
                  )
                })}
              </CommandGroup>
            )}
            <CommandGroup>
              <CommandGroupLabel className="search-group">{t('actions')}</CommandGroupLabel>
              {shown.map(({ key, Icon }) => (
                <CommandItem
                  key={key}
                  className="search-item"
                  value={`action:${key}`}
                  label={t(`action.${key}`)}
                >
                  <CommandItemIcon>
                    <Icon size={16} />
                  </CommandItemIcon>
                  <CommandItemText>{t(`action.${key}`)}</CommandItemText>
                  {SHORTCUTS[key] && (
                    <CommandShortcut className="search-hint" shortcut={SHORTCUTS[key]} />
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
            {others.length > 0 && (
              <CommandGroup>
                <CommandGroupLabel className="search-group">{t('presentations')}</CommandGroupLabel>
                {others.map(item => (
                  <CommandItem
                    key={item.id}
                    className="search-item"
                    value={`open:${item.id}`}
                    label={item.name}
                  >
                    <CommandItemIcon>
                      <PresentationIcon size={16} />
                    </CommandItemIcon>
                    <CommandItemText>{item.name}</CommandItemText>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  )
}

const SHORTCUTS: Partial<Record<ActionKey, string>> = { addSlide: 'mod+enter' }

type Item = {
  key: ActionKey
  Icon: LucideIcon
  run: () => void
  hidden?: boolean
}

type ActionKey =
  | 'present'
  | 'preview'
  | 'edit'
  | 'ask'
  | 'addSlide'
  | 'create'
  | 'settings'
  | 'share'
  | 'downloadHtml'
  | 'downloadPdf'
  | 'help'

function splitValue(value: string) {
  const at = value.indexOf(':')
  return [value.slice(0, at), value.slice(at + 1)] as const
}

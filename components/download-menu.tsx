'use client'

import { useTranslations } from 'next-intl'
import { ArrowDownToLine, ChevronDown, FileText, Globe } from 'lucide-react'
import { Menu, MenuContent, MenuItem, MenuItemIcon, MenuTrigger } from '@ui-sdk/react/menu'

export type DownloadFormat = 'html' | 'pdf'

type Props = {
  busy: boolean
  disabled?: boolean
  onDownload: (format: DownloadFormat) => void
}

const FORMATS = [
  { format: 'html', Icon: Globe },
  { format: 'pdf', Icon: FileText },
] as const

export function DownloadMenu({ busy, disabled, onDownload }: Props) {
  const t = useTranslations('Workspace')
  return (
    <Menu presentation="auto" onAction={value => onDownload(value as DownloadFormat)}>
      <MenuTrigger className="btn" title={t('downloadHint')} disabled={busy || disabled}>
        <ArrowDownToLine size={16} />
        <span>{busy ? t('preparing') : t('download')}</span>
        <ChevronDown size={14} className="download-chevron" />
      </MenuTrigger>
      <MenuContent
        className="download-popover"
        aria-label={t('download')}
        align="end"
        sideOffset={8}
      >
        {FORMATS.map(({ format, Icon }) => (
          <MenuItem key={format} value={format} label={t(`downloadAs.${format}`)}>
            <MenuItemIcon>
              <Icon size={16} />
            </MenuItemIcon>
            <span>
              <strong>{t(`downloadAs.${format}`)}</strong>
              <small>{t(`downloadAs.${format}Hint`)}</small>
            </span>
          </MenuItem>
        ))}
      </MenuContent>
    </Menu>
  )
}

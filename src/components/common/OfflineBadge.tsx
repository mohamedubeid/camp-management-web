import { useTranslation } from 'react-i18next'

import { useAppStore } from '@/app/store/app-store'
import { cn } from '@/lib/utils'

export function OfflineBadge() {
  const { t } = useTranslation()
  const isOnline = useAppStore((state) => state.isOnline)

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium',
        isOnline
          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
          : 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
      )}
    >
      {isOnline ? t('header.online') : t('header.offline')}
    </span>
  )
}

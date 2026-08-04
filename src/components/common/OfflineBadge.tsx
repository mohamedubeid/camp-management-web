import { Wifi, WifiOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { useAppStore } from '@/app/store/app-store'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export function OfflineBadge({ className }: { className?: string }) {
  const { t } = useTranslation()
  const isOnline = useAppStore((state) => state.isOnline)

  return (
    <Badge
      variant={isOnline ? 'success' : 'warning'}
      className={cn('gap-1.5', className)}
    >
      {isOnline ? (
        <Wifi className="size-3" aria-hidden />
      ) : (
        <WifiOff className="size-3" aria-hidden />
      )}
      {isOnline ? t('header.online') : t('header.offline')}
    </Badge>
  )
}

import { CloudOff, Wifi, WifiOff } from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

interface DashboardWelcomeProps {
  campName: string | null
  campCount: number
  isOnline: boolean
  pendingSyncCount: number
  syncLabel: string
  className?: string
}

function greetingKey(hour: number): string {
  if (hour < 12) return 'dashboard.greetingMorning'
  if (hour < 17) return 'dashboard.greetingAfternoon'
  return 'dashboard.greetingEvening'
}

export function DashboardWelcome({
  campName,
  campCount,
  isOnline,
  pendingSyncCount,
  syncLabel,
  className,
}: DashboardWelcomeProps) {
  const { t, i18n } = useTranslation()

  const { greeting, dateLabel } = useMemo(() => {
    const now = new Date()
    return {
      greeting: t(greetingKey(now.getHours())),
      dateLabel: now.toLocaleDateString(i18n.language, {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
    }
  }, [t, i18n.language])

  const displayCamp =
    campName ??
    (campCount > 1
      ? t('dashboard.campCount', { count: campCount })
      : t('dashboard.campUnnamed'))

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl border border-border bg-card shadow-xs',
        'animate-in fade-in-0 slide-in-from-top-2 duration-500',
        className,
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_start,color-mix(in_oklch,var(--primary)_12%,transparent),transparent_55%)]"
      />
      <div className="relative flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-end sm:justify-between sm:px-6 sm:py-6">
        <div className="min-w-0 space-y-1.5">
          <p className="text-sm font-medium text-muted-foreground">{greeting}</p>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {displayCamp}
          </h1>
          <p className="text-sm text-muted-foreground capitalize">{dateLabel}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={isOnline ? 'success' : 'warning'} className="gap-1.5">
            {isOnline ? (
              <Wifi className="size-3.5" />
            ) : (
              <WifiOff className="size-3.5" />
            )}
            {isOnline
              ? t('dashboard.statusOnline')
              : t('dashboard.statusOffline')}
          </Badge>
          <Badge
            variant={pendingSyncCount > 0 ? 'warning' : 'muted'}
            className="gap-1.5"
          >
            <CloudOff className="size-3.5" />
            {pendingSyncCount > 0
              ? t('dashboard.pendingChanges', { count: pendingSyncCount })
              : syncLabel}
          </Badge>
        </div>
      </div>
    </div>
  )
}

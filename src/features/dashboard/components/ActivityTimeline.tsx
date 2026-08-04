import {
  ClipboardList,
  Home,
  Package,
  Pencil,
  RefreshCw,
  type LucideIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { EmptyState } from '@/components/common/EmptyState'
import { Card, CardContent } from '@/components/ui/card'
import type { ActivityItem } from '@/features/dashboard/lib/compute-dashboard-stats'
import { cn } from '@/lib/utils'

const ICONS: Record<ActivityItem['type'], LucideIcon> = {
  family_added: Home,
  family_updated: Pencil,
  aid_created: ClipboardList,
  aid_received: Package,
  sync: RefreshCw,
}

const ICON_STYLES: Record<ActivityItem['type'], string> = {
  family_added: 'bg-primary/10 text-primary',
  family_updated: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
  aid_created: 'bg-amber-500/10 text-amber-800 dark:text-amber-300',
  aid_received: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  sync: 'bg-muted text-muted-foreground',
}

interface ActivityTimelineProps {
  items: ActivityItem[]
  className?: string
}

function formatActivityTime(iso: string, locale: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString(locale, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function ActivityTimeline({ items, className }: ActivityTimelineProps) {
  const { t, i18n } = useTranslation()

  if (items.length === 0) {
    return (
      <EmptyState
        icon={ClipboardList}
        title={t('dashboard.activityEmptyTitle')}
        description={t('dashboard.activityEmptyHint')}
        className={className}
      />
    )
  }

  return (
    <Card className={cn('overflow-hidden', className)}>
      <CardContent className="py-2">
        <ul className="divide-y divide-border/80">
          {items.map((item) => {
            const Icon = ICONS[item.type]
            return (
              <li key={item.id} className="flex gap-3 py-3.5">
                <div
                  className={cn(
                    'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg',
                    ICON_STYLES[item.type],
                  )}
                >
                  <Icon className="size-4" strokeWidth={1.75} />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                    <p className="text-sm font-medium text-foreground">
                      {item.title}
                    </p>
                    <time className="text-xs text-muted-foreground tabular-nums">
                      {formatActivityTime(item.at, i18n.language)}
                    </time>
                  </div>
                  {item.description ? (
                    <p className="truncate text-xs text-muted-foreground">
                      {item.description}
                    </p>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ul>
      </CardContent>
    </Card>
  )
}

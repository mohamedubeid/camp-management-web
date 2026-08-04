import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface StatCardProps {
  title: ReactNode
  value: ReactNode
  icon?: LucideIcon
  description?: ReactNode
  className?: string
  iconClassName?: string
}

/**
 * Compact metric card for dashboard overviews.
 */
export function StatCard({
  title,
  value,
  icon: Icon,
  description,
  className,
  iconClassName,
}: StatCardProps) {
  return (
    <Card className={cn('overflow-hidden', className)}>
      <CardContent className="flex items-start gap-3 py-4">
        {Icon ? (
          <div
            className={cn(
              'flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary',
              iconClassName,
            )}
          >
            <Icon className="size-5" strokeWidth={1.75} />
          </div>
        ) : null}
        <div className="min-w-0 space-y-0.5">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {title}
          </p>
          <p className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
            {value}
          </p>
          {description ? (
            <p className="text-xs text-muted-foreground">{description}</p>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}

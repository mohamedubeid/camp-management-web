import type { LucideIcon } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'

import { Card, CardContent } from '@/components/ui/card'
import { useCountUp } from '@/features/dashboard/lib/use-count-up'
import { cn } from '@/lib/utils'

interface StatisticCardProps {
  title: ReactNode
  value: number
  icon: LucideIcon
  description?: ReactNode
  percentage?: number | null
  iconClassName?: string
  className?: string
  style?: CSSProperties
}

export function StatisticCard({
  title,
  value,
  icon: Icon,
  description,
  percentage,
  iconClassName,
  className,
  style,
}: StatisticCardProps) {
  const display = useCountUp(value)

  return (
    <Card
      className={cn(
        'overflow-hidden transition-shadow duration-200 hover:shadow-md',
        'animate-in fade-in-0 slide-in-from-bottom-2 fill-mode-both',
        className,
      )}
      style={style}
    >
      <CardContent className="flex items-start gap-3 py-4">
        <div
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary',
            iconClassName,
          )}
        >
          <Icon className="size-5" strokeWidth={1.75} />
        </div>
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {title}
          </p>
          <div className="flex flex-wrap items-baseline gap-2">
            <p className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
              {display.toLocaleString()}
            </p>
            {percentage != null && percentage > 0 ? (
              <span className="text-xs font-medium text-muted-foreground tabular-nums">
                {percentage}%
              </span>
            ) : null}
          </div>
          {description ? (
            <p className="text-xs text-muted-foreground">{description}</p>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}

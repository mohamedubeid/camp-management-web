import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface InsightCardProps {
  title: ReactNode
  value: ReactNode
  description?: ReactNode
  icon: LucideIcon
  iconClassName?: string
  className?: string
}

export function InsightCard({
  title,
  value,
  description,
  icon: Icon,
  iconClassName,
  className,
}: InsightCardProps) {
  return (
    <Card
      className={cn(
        'overflow-hidden transition-shadow duration-200 hover:shadow-md',
        className,
      )}
    >
      <CardContent className="flex gap-3 py-4">
        <div
          className={cn(
            'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-sky-500/10 text-sky-700 dark:text-sky-300',
            iconClassName,
          )}
        >
          <Icon className="size-4" strokeWidth={1.75} />
        </div>
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-medium text-muted-foreground">{title}</p>
          <p className="text-lg font-semibold tracking-tight text-foreground tabular-nums">
            {value}
          </p>
          {description ? (
            <p className="text-xs leading-relaxed text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}

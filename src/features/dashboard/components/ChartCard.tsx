import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { EmptyState } from '@/components/common/EmptyState'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface ChartCardProps {
  title: ReactNode
  description?: ReactNode
  icon?: LucideIcon
  children: ReactNode
  empty?: boolean
  emptyTitle?: ReactNode
  emptyDescription?: ReactNode
  className?: string
  contentClassName?: string
}

export function ChartCard({
  title,
  description,
  icon: Icon,
  children,
  empty,
  emptyTitle,
  emptyDescription,
  className,
  contentClassName,
}: ChartCardProps) {
  return (
    <Card
      className={cn(
        'flex h-full flex-col overflow-hidden transition-shadow duration-200 hover:shadow-md',
        className,
      )}
    >
      <CardHeader className="border-b-0 pb-0">
        <CardTitle className="flex items-center gap-2 text-sm">
          {Icon ? <Icon className="size-4 text-primary" strokeWidth={1.75} /> : null}
          {title}
        </CardTitle>
        {description ? (
          <CardDescription>{description}</CardDescription>
        ) : null}
      </CardHeader>
      <CardContent className={cn('flex flex-1 flex-col pt-2', contentClassName)}>
        {empty ? (
          <EmptyState
            className="min-h-48 flex-1 border-0 bg-transparent py-8"
            title={emptyTitle}
            description={emptyDescription}
          />
        ) : (
          <div className="min-h-52 w-full flex-1">{children}</div>
        )}
      </CardContent>
    </Card>
  )
}

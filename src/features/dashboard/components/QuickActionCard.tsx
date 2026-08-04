import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { cn } from '@/lib/utils'

interface QuickActionCardProps {
  title: ReactNode
  description?: ReactNode
  icon: LucideIcon
  to?: string
  onClick?: () => void
  disabled?: boolean
  iconClassName?: string
  className?: string
}

export function QuickActionCard({
  title,
  description,
  icon: Icon,
  to,
  onClick,
  disabled,
  iconClassName,
  className,
}: QuickActionCardProps) {
  const content = (
    <>
      <div
        className={cn(
          'flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary',
          iconClassName,
        )}
      >
        <Icon className="size-5" strokeWidth={1.75} />
      </div>
      <div className="min-w-0 space-y-0.5 text-start">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        {description ? (
          <p className="text-xs text-muted-foreground">{description}</p>
        ) : null}
      </div>
    </>
  )

  const styles = cn(
    'flex w-full items-center gap-3 rounded-xl border border-border bg-card px-4 py-3.5 text-start shadow-xs',
    'transition-[box-shadow,transform,background-color] duration-200',
    'hover:bg-muted/40 hover:shadow-md active:scale-[0.99]',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
    disabled && 'pointer-events-none opacity-50',
    className,
  )

  if (to && !disabled) {
    return (
      <Link to={to} className={styles}>
        {content}
      </Link>
    )
  }

  return (
    <button type="button" className={styles} onClick={onClick} disabled={disabled}>
      {content}
    </button>
  )
}

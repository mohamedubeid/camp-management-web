import type { ComponentProps, ReactNode } from 'react'
import type { VariantProps } from 'class-variance-authority'

import { Button, buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/**
 * Row of separate table action buttons (no shared chrome).
 */
export function TableActions({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'inline-flex flex-nowrap items-center gap-1.5 whitespace-nowrap',
        className,
      )}
    >
      {children}
    </div>
  )
}

type TableActionTone = 'default' | 'primary' | 'success' | 'warning' | 'danger'

const toneClass: Record<TableActionTone, string> = {
  default: '',
  primary:
    'border-primary/25 text-primary hover:bg-primary/10 hover:text-primary',
  success:
    'border-emerald-500/30 text-emerald-700 hover:bg-emerald-500/10 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300',
  warning:
    'border-amber-500/35 text-amber-800 hover:bg-amber-500/10 hover:text-amber-900 dark:text-amber-300 dark:hover:text-amber-200',
  danger:
    'border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive',
}

type TableActionButtonProps = ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    tone?: TableActionTone
    asChild?: boolean
  }

/**
 * Outline action button with a semantic tone for table rows.
 */
export function TableActionButton({
  className,
  tone = 'default',
  size = 'sm',
  variant = 'outline',
  ...props
}: TableActionButtonProps) {
  return (
    <Button
      variant={variant}
      size={size}
      className={cn(
        'h-7 gap-1.5 px-2.5 text-xs font-medium sm:px-2',
        toneClass[tone],
        className,
      )}
      {...props}
    />
  )
}

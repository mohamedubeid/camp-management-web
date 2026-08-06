import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

export function DetailSection({
  title,
  children,
  className,
}: {
  title: string
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cn('space-y-3', className)}>
      <h3 className="border-b border-primary/20 pb-1.5 text-sm font-semibold tracking-tight text-foreground">
        <span className="inline-flex items-center gap-2">
          <span
            className="size-1.5 shrink-0 rounded-full bg-primary"
            aria-hidden
          />
          {title}
        </span>
      </h3>
      {children}
    </section>
  )
}

export function DetailGrid({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <dl
      className={cn(
        'grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2',
        className,
      )}
    >
      {children}
    </dl>
  )
}

export function DetailItem({
  label,
  children,
  className,
  fullWidth,
}: {
  label: string
  children: ReactNode
  className?: string
  fullWidth?: boolean
}) {
  return (
    <div className={cn(fullWidth && 'sm:col-span-2', className)}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium text-foreground break-words">
        {children}
      </dd>
    </div>
  )
}

export function DetailEmpty({ label }: { label: string }) {
  return <span className="font-normal text-muted-foreground">{label}</span>
}

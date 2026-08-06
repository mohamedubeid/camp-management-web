import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface BackLinkProps {
  to: string
  children: ReactNode
  className?: string
}

/**
 * Page-level back navigation. Outline + primary icon so it reads as a
 * control, not body text — ghost links were blending into titles.
 */
export function BackLink({ to, children, className }: BackLinkProps) {
  return (
    <Button
      asChild
      type="button"
      variant="outline"
      size="sm"
      className={cn(
        'border-border/80 bg-background font-medium text-muted-foreground shadow-none',
        'hover:border-primary/25 hover:bg-accent hover:text-accent-foreground',
        '[&_svg]:text-primary',
        className,
      )}
    >
      <Link to={to}>
        <ArrowLeft data-icon="inline-start" className="rtl:rotate-180" />
        {children}
      </Link>
    </Button>
  )
}

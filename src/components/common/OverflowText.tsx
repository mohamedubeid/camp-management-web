import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'

import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@/components/ui/hover-card'
import { cn } from '@/lib/utils'

type OverflowTextProps = {
  text: string
  /** Max visible lines before clamping. Default 2. */
  lines?: 2 | 3
  className?: string
  emptyFallback?: ReactNode
}

/**
 * Shows clamped multi-line text; when content overflows, hover reveals the full value.
 */
export function OverflowText({
  text,
  lines = 2,
  className,
  emptyFallback,
}: OverflowTextProps) {
  const textRef = useRef<HTMLSpanElement>(null)
  const [overflowing, setOverflowing] = useState(false)
  const value = text.trim()

  useLayoutEffect(() => {
    const node = textRef.current
    if (!node || !value) {
      setOverflowing(false)
      return
    }

    const check = () => {
      setOverflowing(
        node.scrollHeight > node.clientHeight + 1 ||
          node.scrollWidth > node.clientWidth + 1,
      )
    }

    check()
    const observer = new ResizeObserver(check)
    observer.observe(node)
    return () => observer.disconnect()
  }, [value, lines])

  if (!value) {
    return emptyFallback ?? null
  }

  const clamped = (
    <span
      ref={textRef}
      className={cn(
        'block text-start break-words whitespace-normal',
        lines === 3 ? 'line-clamp-3' : 'line-clamp-2',
        className,
      )}
    >
      {value}
    </span>
  )

  if (!overflowing) {
    return clamped
  }

  return (
    <HoverCard openDelay={200} closeDelay={100}>
      <HoverCardTrigger asChild>
        <button
          type="button"
          className="block w-full max-w-full cursor-help rounded-sm text-start outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          {clamped}
        </button>
      </HoverCardTrigger>
      <HoverCardContent className="max-h-64 overflow-y-auto leading-relaxed whitespace-pre-wrap break-words">
        {value}
      </HoverCardContent>
    </HoverCard>
  )
}

import { useEffect, useState } from 'react'

/**
 * Animates a numeric value from 0 to `value` on mount / value change.
 */
export function useCountUp(value: number, durationMs = 700): number {
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    if (!Number.isFinite(value)) {
      setDisplay(0)
      return
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (prefersReduced || durationMs <= 0) {
      setDisplay(value)
      return
    }

    let frame = 0
    const start = performance.now()
    const from = 0
    const delta = value - from

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs)
      const eased = 1 - (1 - progress) ** 3
      setDisplay(Math.round(from + delta * eased))
      if (progress < 1) {
        frame = requestAnimationFrame(tick)
      }
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value, durationMs])

  return display
}

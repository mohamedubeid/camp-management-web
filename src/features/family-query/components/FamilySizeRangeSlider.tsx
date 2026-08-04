import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

const FAMILY_SIZE_MIN = 0
const FAMILY_SIZE_MAX = 30

type FamilySizeRangeSliderProps = {
  minValue: string
  maxValue: string
  onChange: (next: { minFamilySize: string; maxFamilySize: string }) => void
  className?: string
}

function parseBound(raw: string, fallback: number) {
  if (!raw.trim()) return fallback
  const value = Number(raw)
  if (!Number.isFinite(value)) return fallback
  return Math.min(FAMILY_SIZE_MAX, Math.max(FAMILY_SIZE_MIN, value))
}

export function FamilySizeRangeSlider({
  minValue,
  maxValue,
  onChange,
  className,
}: FamilySizeRangeSliderProps) {
  const { t } = useTranslation()
  const [activeThumb, setActiveThumb] = useState<'min' | 'max' | null>(null)

  const min = parseBound(minValue, FAMILY_SIZE_MIN)
  const max = parseBound(maxValue, FAMILY_SIZE_MAX)

  const rangePercent = useMemo(() => {
    const span = FAMILY_SIZE_MAX - FAMILY_SIZE_MIN || 1
    return {
      start: ((min - FAMILY_SIZE_MIN) / span) * 100,
      end: ((max - FAMILY_SIZE_MIN) / span) * 100,
    }
  }, [max, min])

  function commit(nextMin: number, nextMax: number) {
    const low = Math.min(nextMin, nextMax)
    const high = Math.max(nextMin, nextMax)
    onChange({
      minFamilySize: low <= FAMILY_SIZE_MIN ? '' : String(low),
      maxFamilySize: high >= FAMILY_SIZE_MAX ? '' : String(high),
    })
  }

  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-sky-900/80 dark:text-sky-100/80">
          {t('reports.filters.familySizeRange')}
        </span>
        <span className="text-xs tabular-nums text-muted-foreground">
          {min} — {max}
        </span>
      </div>

      <div className="relative h-8">
        <div className="pointer-events-none absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-sky-500/20" />
        <div
          className="pointer-events-none absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-sky-600"
          style={{
            insetInlineStart: `${rangePercent.start}%`,
            width: `${Math.max(0, rangePercent.end - rangePercent.start)}%`,
          }}
        />

        <input
          type="range"
          min={FAMILY_SIZE_MIN}
          max={FAMILY_SIZE_MAX}
          step={1}
          value={min}
          aria-label={t('reports.filters.minFamilySize')}
          className={cn(
            'family-size-range absolute inset-x-0 top-0 h-8 w-full appearance-none bg-transparent',
            activeThumb === 'min' ? 'z-40' : 'z-20',
          )}
          onPointerDown={() => setActiveThumb('min')}
          onPointerUp={() => setActiveThumb(null)}
          onBlur={() => setActiveThumb(null)}
          onChange={(event) => {
            const nextMin = Number(event.target.value)
            commit(Math.min(nextMin, max), max)
          }}
        />
        <input
          type="range"
          min={FAMILY_SIZE_MIN}
          max={FAMILY_SIZE_MAX}
          step={1}
          value={max}
          aria-label={t('reports.filters.maxFamilySize')}
          className={cn(
            'family-size-range absolute inset-x-0 top-0 h-8 w-full appearance-none bg-transparent',
            activeThumb === 'max' || max - min < 2 ? 'z-40' : 'z-30',
          )}
          onPointerDown={() => setActiveThumb('max')}
          onPointerUp={() => setActiveThumb(null)}
          onBlur={() => setActiveThumb(null)}
          onChange={(event) => {
            const nextMax = Number(event.target.value)
            commit(min, Math.max(nextMax, min))
          }}
        />
      </div>
    </div>
  )
}

export const FAMILY_SIZE_RANGE = {
  min: FAMILY_SIZE_MIN,
  max: FAMILY_SIZE_MAX,
} as const

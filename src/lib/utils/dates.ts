/**
 * All user-facing dates are Gregorian.
 * Never inherit Hijri/Islamic from the browser, OS, or `ar-SA` defaults.
 */
const GREGORIAN = 'gregory' as const

export function gregorianLocale(locale: string): string {
  const base = locale.toLowerCase().startsWith('ar') ? 'ar' : 'en'
  return `${base}-u-ca-gregory`
}

function gregorianFormat(
  locale: string,
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat(gregorianLocale(locale), {
    calendar: GREGORIAN,
    ...options,
  })
}

export function nowIso(): string {
  return new Date().toISOString()
}

/** Local Gregorian `YYYY-MM-DD`, optionally offset by whole days. */
export function todayDateInputValue(offsetDays = 0): string {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() + offsetDays)
  return toIsoDateLocal(date)
}

function toIsoDateLocal(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function parseDateOnly(value: string): Date | null {
  const dateOnly = toDateInputValue(value)
  if (!dateOnly) return null
  const year = Number(dateOnly.slice(0, 4))
  const month = Number(dateOnly.slice(5, 7))
  const day = Number(dateOnly.slice(8, 10))
  const local = new Date(year, month - 1, day)
  if (
    local.getFullYear() !== year ||
    local.getMonth() !== month - 1 ||
    local.getDate() !== day
  ) {
    return null
  }
  return local
}

/**
 * Normalize a stored date to `YYYY-MM-DD` for `<input type="date">`.
 * Accepts `YYYY-MM-DD` or ISO datetimes. Returns '' when empty/invalid.
 */
export function toDateInputValue(
  value: string | null | undefined,
): string {
  const trimmed = value?.trim() ?? ''
  if (!trimmed) return ''

  const dateOnly = trimmed.slice(0, 10)
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateOnly)) {
    const year = Number(dateOnly.slice(0, 4))
    const month = Number(dateOnly.slice(5, 7))
    const day = Number(dateOnly.slice(8, 10))
    const local = new Date(year, month - 1, day)
    if (
      local.getFullYear() === year &&
      local.getMonth() === month - 1 &&
      local.getDate() === day
    ) {
      return dateOnly
    }
  }

  const parsed = new Date(trimmed)
  if (Number.isNaN(parsed.getTime())) return ''
  return toIsoDateLocal(parsed)
}

/**
 * Format a stored date-only value with numeric Gregorian day/month/year.
 */
export function formatDateOnly(
  value: string | null | undefined,
  locale: string,
  options?: { weekday?: 'long' | 'short' },
): string {
  const local = parseDateOnly(value ?? '')
  if (!local) return ''
  return formatGregorianDate(local, locale, options)
}

export function formatGregorianDate(
  date: Date,
  locale: string,
  options?: { weekday?: 'long' | 'short' },
): string {
  if (Number.isNaN(date.getTime())) return ''
  return gregorianFormat(locale, {
    weekday: options?.weekday,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date)
}

/** Format an ISO timestamp (created/updated/received) in Gregorian. */
export function formatDateTime(
  value: string | null | undefined,
  locale: string,
): string {
  const trimmed = value?.trim() ?? ''
  if (!trimmed) return ''
  const parsed = new Date(trimmed)
  if (Number.isNaN(parsed.getTime())) return ''
  return gregorianFormat(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed)
}

/** Format a `YYYY-MM` key or Date as numeric Gregorian month + year. */
export function formatMonthYear(
  value: string | Date,
  locale: string,
): string {
  let date: Date | null = null
  if (value instanceof Date) {
    date = Number.isNaN(value.getTime()) ? null : value
  } else {
    const match = /^(\d{4})-(\d{2})$/.exec(value.trim())
    if (match) {
      date = new Date(Number(match[1]), Number(match[2]) - 1, 1)
    } else {
      date = parseDateOnly(value)
    }
  }
  if (!date) return typeof value === 'string' ? value : ''
  return gregorianFormat(locale, {
    month: '2-digit',
    year: 'numeric',
  }).format(date)
}

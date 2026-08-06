export function nowIso(): string {
  return new Date().toISOString()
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
  const year = parsed.getFullYear()
  const month = String(parsed.getMonth() + 1).padStart(2, '0')
  const day = String(parsed.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Format a stored birth/date value as a locale date (no time).
 * Accepts `YYYY-MM-DD` or ISO datetimes.
 */
export function formatDateOnly(
  value: string | null | undefined,
  locale: string,
): string {
  const trimmed = value?.trim() ?? ''
  if (!trimmed) return ''

  const dateOnly = toDateInputValue(trimmed)
  if (!dateOnly) return trimmed

  const year = Number(dateOnly.slice(0, 4))
  const month = Number(dateOnly.slice(5, 7))
  const day = Number(dateOnly.slice(8, 10))
  const local = new Date(year, month - 1, day)
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(local)
}


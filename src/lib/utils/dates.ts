export function nowIso(): string {
  return new Date().toISOString()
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

  const dateOnly = trimmed.slice(0, 10)
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateOnly)
  if (match) {
    const year = Number(match[1])
    const month = Number(match[2])
    const day = Number(match[3])
    const local = new Date(year, month - 1, day)
    if (
      local.getFullYear() !== year ||
      local.getMonth() !== month - 1 ||
      local.getDate() !== day
    ) {
      return dateOnly
    }
    return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(
      local,
    )
  }

  const parsed = new Date(trimmed)
  if (Number.isNaN(parsed.getTime())) return trimmed
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(parsed)
}


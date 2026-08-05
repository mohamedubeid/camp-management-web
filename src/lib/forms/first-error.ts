import type { FieldErrors, FieldValues } from 'react-hook-form'

/** Depth-first path to the first leaf FieldError in a react-hook-form errors object. */
export function getFirstErrorPath(
  errors: FieldErrors<FieldValues>,
  prefix = '',
): string | undefined {
  for (const key of Object.keys(errors)) {
    const value = errors[key]
    if (!value || typeof value !== 'object') continue

    const path = prefix ? `${prefix}.${key}` : key

    if (Array.isArray(value)) {
      for (let index = 0; index < value.length; index += 1) {
        const item = value[index]
        if (!item || typeof item !== 'object') continue
        if ('message' in item && item.message) {
          return `${path}.${index}`
        }
        const nested = getFirstErrorPath(
          item as FieldErrors<FieldValues>,
          `${path}.${index}`,
        )
        if (nested) return nested
      }
      continue
    }

    if ('message' in value && value.message) {
      return path
    }

    const nested = getFirstErrorPath(value as FieldErrors<FieldValues>, path)
    if (nested) return nested
  }

  return undefined
}

/** Message of the first leaf FieldError, if any. */
export function getFirstErrorMessage(
  errors: FieldErrors<FieldValues>,
): string | undefined {
  for (const key of Object.keys(errors)) {
    const value = errors[key]
    if (!value || typeof value !== 'object') continue

    if (Array.isArray(value)) {
      for (const item of value) {
        if (!item || typeof item !== 'object') continue
        if ('message' in item && typeof item.message === 'string') {
          return item.message
        }
        const nested = getFirstErrorMessage(item as FieldErrors<FieldValues>)
        if (nested) return nested
      }
      continue
    }

    if ('message' in value && typeof value.message === 'string') {
      return value.message
    }

    const nested = getFirstErrorMessage(value as FieldErrors<FieldValues>)
    if (nested) return nested
  }

  return undefined
}

export function focusAndScrollToField(path: string): void {
  const escaped = path.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
  const byName = document.querySelector(
    `[name="${escaped}"]`,
  ) as HTMLElement | null

  if (byName) {
    byName.scrollIntoView({ behavior: 'smooth', block: 'center' })
    if (
      typeof byName.focus === 'function' &&
      (byName instanceof HTMLInputElement ||
        byName instanceof HTMLSelectElement ||
        byName instanceof HTMLTextAreaElement ||
        byName.tabIndex >= 0)
    ) {
      byName.focus({ preventScroll: true })
    }
    return
  }

  const memberMatch = /^members\.(\d+)/.exec(path)
  if (memberMatch) {
    const el = document.getElementById(
      `household-member-${Number(memberMatch[1]) + 1}`,
    )
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

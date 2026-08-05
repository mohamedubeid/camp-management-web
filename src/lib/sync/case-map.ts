/**
 * Wire format helpers: Dexie uses camelCase; Laravel uses snake_case.
 */

export function toSnakeKey(key: string): string {
  return key.replace(/([A-Z])/g, '_$1').toLowerCase()
}

export function toCamelKey(key: string): string {
  return key.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase())
}

export function keysToSnake(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(keysToSnake)
  }
  if (value !== null && typeof value === 'object' && !(value instanceof Date)) {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[toSnakeKey(k)] = keysToSnake(v)
    }
    return out
  }
  return value
}

export function keysToCamel(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(keysToCamel)
  }
  if (value !== null && typeof value === 'object' && !(value instanceof Date)) {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[toCamelKey(k)] = keysToCamel(v)
    }
    return out
  }
  return value
}

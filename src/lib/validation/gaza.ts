/** Palestinian civil ID: exactly 9 digits, no separators. */
export const PALESTINIAN_ID_PATTERN = /^\d{9}$/

/** Gaza local mobile: 059 or 056 + 7 digits (10 total). */
export const GAZA_MOBILE_PATTERN = /^05[69]\d{7}$/

export function isValidPalestinianId(value: string): boolean {
  return PALESTINIAN_ID_PATTERN.test(value.trim())
}

export function isValidGazaMobile(value: string): boolean {
  return GAZA_MOBILE_PATTERN.test(value.trim())
}

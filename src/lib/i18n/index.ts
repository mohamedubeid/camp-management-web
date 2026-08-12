import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

import ar from '@/lib/i18n/locales/ar.json'
import en from '@/lib/i18n/locales/en.json'

export const locales = ['ar', 'en'] as const
export type Locale = (typeof locales)[number]

export const defaultLocale: Locale = 'ar'

export function isLocale(value: unknown): value is Locale {
  return value === 'ar' || value === 'en'
}

export function isRtl(locale: Locale): boolean {
  return locale === 'ar'
}

export function applyDocumentLocale(locale: Locale): void {
  const root = document.documentElement
  // `-u-ca-gregory` keeps native date pickers and Intl off Hijri/Islamic.
  root.lang = locale === 'ar' ? 'ar-u-ca-gregory' : 'en-u-ca-gregory'
  root.dir = isRtl(locale) ? 'rtl' : 'ltr'
}

void i18n.use(initReactI18next).init({
  resources: {
    ar: { translation: ar },
    en: { translation: en },
  },
  lng: defaultLocale,
  fallbackLng: defaultLocale,
  interpolation: {
    escapeValue: false,
  },
})

/** Translate Zod / error messages that are stored as i18n keys. */
export function translateMessage(
  t: (key: string, options?: Record<string, unknown>) => string,
  message: string | undefined,
): string {
  if (!message) return ''
  if (/^[a-z][a-zA-Z0-9]*(\.[a-zA-Z0-9]+)+$/.test(message)) {
    return t(message)
  }
  return message
}

export { i18n }

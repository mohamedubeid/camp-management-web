import { create } from 'zustand'

import { STORAGE_KEYS } from '@/constants/storage-keys'
import {
  applyDocumentLocale,
  defaultLocale,
  i18n,
  isLocale,
  type Locale,
} from '@/lib/i18n'

function readStoredLocale(): Locale {
  const raw = localStorage.getItem(STORAGE_KEYS.locale)
  return isLocale(raw) ? raw : defaultLocale
}

interface UiState {
  sidebarOpen: boolean
  setSidebarOpen: (open: boolean) => void
  toggleSidebar: () => void
  locale: Locale
  setLocale: (locale: Locale) => void
  hydrateLocale: () => void
}

export const useUiStore = create<UiState>((set) => ({
  sidebarOpen: true,
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  locale: defaultLocale,
  setLocale: (locale) => {
    localStorage.setItem(STORAGE_KEYS.locale, locale)
    void i18n.changeLanguage(locale)
    applyDocumentLocale(locale)
    set({ locale })
  },
  hydrateLocale: () => {
    const locale = readStoredLocale()
    void i18n.changeLanguage(locale)
    applyDocumentLocale(locale)
    set({ locale })
  },
}))

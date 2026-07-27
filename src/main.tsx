import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import App from '@/App'
import { STORAGE_KEYS } from '@/constants/storage-keys'
import {
  applyDocumentLocale,
  defaultLocale,
  i18n,
  isLocale,
} from '@/lib/i18n'
import '@/index.css'

// Apply locale before first paint to avoid LTR flash when Arabic is default.
const bootLocale = (() => {
  const raw = localStorage.getItem(STORAGE_KEYS.locale)
  return isLocale(raw) ? raw : defaultLocale
})()
void i18n.changeLanguage(bootLocale)
applyDocumentLocale(bootLocale)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

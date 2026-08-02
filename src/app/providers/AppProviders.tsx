import { useEffect, type ReactNode } from 'react'
import { I18nextProvider } from 'react-i18next'

import { useAuthStore } from '@/app/store/auth-store'
import { useUiStore } from '@/app/store/ui-store'
import { Toaster } from '@/components/ui/sonner'
import { ConfirmDialogHost } from '@/components/confirm-dialog'
import { AUTH_UNAUTHORIZED_EVENT } from '@/lib/api/client'
import { i18n } from '@/lib/i18n'

interface AppProvidersProps {
  children: ReactNode
}

export function AppProviders({ children }: AppProvidersProps) {
  const hydrate = useAuthStore((state) => state.hydrate)
  const handleUnauthorized = useAuthStore((state) => state.handleUnauthorized)
  const hydrateLocale = useUiStore((state) => state.hydrateLocale)

  useEffect(() => {
    hydrateLocale()
  }, [hydrateLocale])

  useEffect(() => {
    void hydrate()
  }, [hydrate])

  useEffect(() => {
    const onUnauthorized = () => {
      // Soft 401: clear token, keep local Dexie data, stay in the app offline.
      handleUnauthorized()
    }

    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, onUnauthorized)
    return () => {
      window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, onUnauthorized)
    }
  }, [handleUnauthorized])

  return (
    <I18nextProvider i18n={i18n}>
      {children}
      <Toaster />
      <ConfirmDialogHost />
    </I18nextProvider>
  )
}

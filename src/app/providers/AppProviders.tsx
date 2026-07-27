import { useEffect, type ReactNode } from 'react'

import { useAuthStore } from '@/app/store/auth-store'
import { AUTH_UNAUTHORIZED_EVENT } from '@/lib/api/client'

interface AppProvidersProps {
  children: ReactNode
}

export function AppProviders({ children }: AppProvidersProps) {
  const hydrate = useAuthStore((state) => state.hydrate)
  const handleUnauthorized = useAuthStore((state) => state.handleUnauthorized)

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

  return children
}

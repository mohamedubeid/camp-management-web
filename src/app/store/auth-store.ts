import { create } from 'zustand'

import { authService, type AuthSession } from '@/services/auth.service'
import { syncEngine } from '@/sync'

interface AuthState {
  session: AuthSession | null
  /** True when a local session exists (token optional — offline use after 401). */
  isAuthenticated: boolean
  /** True when a Sanctum token is present and sync may run. */
  hasToken: boolean
  /** Token was rejected; user must sign in again before sync. Local data kept. */
  needsReauth: boolean
  isHydrated: boolean
  hydrate: () => Promise<void>
  login: (nationalId: string, password: string) => Promise<void>
  logout: () => Promise<void>
  handleUnauthorized: () => void
}

function derive(session: AuthSession | null) {
  return {
    session,
    isAuthenticated: Boolean(session?.userId),
    hasToken: Boolean(session?.token),
    needsReauth: Boolean(session && !session.token),
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  isAuthenticated: false,
  hasToken: false,
  needsReauth: false,
  isHydrated: false,

  hydrate: async () => {
    const session = authService.getStoredSession()
    if (session) {
      await authService.ensureLocalDatabase()
    }

    set({
      ...derive(session),
      isHydrated: true,
    })
  },

  login: async (nationalId, password) => {
    const session = await authService.login({ nationalId, password })
    syncEngine.resumeAfterLogin()
    set({
      ...derive(session),
      isHydrated: true,
    })
    // Resume auto-sync after a successful (re)login.
    void syncEngine.run({ reason: 'login' })
  },

  logout: async () => {
    syncEngine.pause('logout')
    await authService.logout()
    set({
      ...derive(null),
    })
  },

  handleUnauthorized: () => {
    const session = authService.invalidateToken()
    syncEngine.pause('unauthorized')
    set({
      ...derive(session),
    })
  },
}))

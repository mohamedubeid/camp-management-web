import { create } from 'zustand'

import { authService, type AuthSession } from '@/services/auth.service'

interface AuthState {
  token: string | null
  user: AuthSession['user'] | null
  isAuthenticated: boolean
  isHydrated: boolean
  hydrate: () => void
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,
  isAuthenticated: false,
  isHydrated: false,

  hydrate: () => {
    const session = authService.getStoredSession()
    set({
      token: session?.token ?? null,
      user: session?.user ?? null,
      isAuthenticated: Boolean(session?.token),
      isHydrated: true,
    })
  },

  login: async (email, password) => {
    const session = await authService.login({ email, password })
    set({
      token: session.token,
      user: session.user,
      isAuthenticated: true,
      isHydrated: true,
    })
  },

  logout: async () => {
    await authService.logout()
    set({
      token: null,
      user: null,
      isAuthenticated: false,
    })
  },
}))

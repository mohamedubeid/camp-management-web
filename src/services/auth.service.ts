import { apiClient } from '@/lib/api'
import { API_ENDPOINTS } from '@/lib/api/endpoints'
import { STORAGE_KEYS } from '@/constants/storage-keys'
import type { User } from '@/types/entities'

export interface LoginCredentials {
  email: string
  password: string
}

export interface AuthSession {
  token: string
  user: Pick<User, 'id' | 'name' | 'email'>
}

function readStoredSession(): AuthSession | null {
  const token = localStorage.getItem(STORAGE_KEYS.authToken)
  const rawUser = localStorage.getItem(STORAGE_KEYS.authUser)
  if (!token || !rawUser) return null

  try {
    return { token, user: JSON.parse(rawUser) as AuthSession['user'] }
  } catch {
    return null
  }
}

function persistSession(session: AuthSession): void {
  localStorage.setItem(STORAGE_KEYS.authToken, session.token)
  localStorage.setItem(STORAGE_KEYS.authUser, JSON.stringify(session.user))
}

function clearSession(): void {
  localStorage.removeItem(STORAGE_KEYS.authToken)
  localStorage.removeItem(STORAGE_KEYS.authUser)
}

export const authService = {
  getStoredSession(): AuthSession | null {
    return readStoredSession()
  },

  /**
   * Offline-friendly login shell.
   * Uses the API when available; falls back to a local demo session offline.
   */
  async login(credentials: LoginCredentials): Promise<AuthSession> {
    try {
      const { data } = await apiClient.post<{
        token: string
        user: AuthSession['user']
      }>(API_ENDPOINTS.login, credentials)

      const session: AuthSession = {
        token: data.token,
        user: data.user,
      }
      persistSession(session)
      return session
    } catch {
      if (!navigator.onLine) {
        const session: AuthSession = {
          token: `offline-${crypto.randomUUID()}`,
          user: {
            id: crypto.randomUUID(),
            name: 'Camp Manager',
            email: credentials.email,
          },
        }
        persistSession(session)
        return session
      }
      throw new Error('Login failed. Check your credentials and try again.')
    }
  },

  async logout(): Promise<void> {
    try {
      if (navigator.onLine) {
        await apiClient.post(API_ENDPOINTS.logout)
      }
    } finally {
      clearSession()
    }
  },
}

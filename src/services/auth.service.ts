import axios from 'axios'

import { apiClient } from '@/lib/api'
import { API_ENDPOINTS } from '@/lib/api/endpoints'
import { STORAGE_KEYS } from '@/constants/storage-keys'
import { AUTH_DEVICE_NAME } from '@/lib/auth/constants'
import { db } from '@/lib/db'
import { nowIso } from '@/lib/utils'
import type { ApiAuthUser, ApiLoginResponse } from '@/types/api-auth'

export interface LoginCredentials {
  email: string
  password: string
  deviceName?: string
}

/**
 * Local session — not business data.
 * Startup only checks this; no server call required to open the app.
 */
export interface AuthSession {
  token: string | null
  userId: string
  email: string
  name: string
  loggedInAt: string
}

function mapApiUser(user: ApiAuthUser): Pick<AuthSession, 'userId' | 'email' | 'name'> {
  return {
    userId: user.id,
    email: user.email,
    name: user.name,
  }
}

function readStoredSession(): AuthSession | null {
  const raw = localStorage.getItem(STORAGE_KEYS.authSession)
  if (!raw) return null

  try {
    const session = JSON.parse(raw) as AuthSession
    if (!session.userId || !session.email) return null
    return session
  } catch {
    return null
  }
}

function persistSession(session: AuthSession): void {
  localStorage.setItem(STORAGE_KEYS.authSession, JSON.stringify(session))
}

function clearSession(): void {
  localStorage.removeItem(STORAGE_KEYS.authSession)
}

async function ensureLocalDatabase(): Promise<void> {
  if (!db.isOpen()) {
    await db.open()
  }
}

function getLoginErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return 'Internet is required for the first sign-in. Check your connection and try again.'
    }
    const message = (error.response.data as { message?: string } | undefined)?.message
    if (message) return message
  }
  return 'Login failed. Check your credentials and try again.'
}

export const authService = {
  getStoredSession(): AuthSession | null {
    return readStoredSession()
  },

  hasToken(): boolean {
    return Boolean(readStoredSession()?.token)
  },

  async ensureLocalDatabase(): Promise<void> {
    await ensureLocalDatabase()
  },

  /**
   * First login requires the Laravel API (internet).
   * On success, the Sanctum token is stored locally for offline app use + later sync.
   */
  async login(credentials: LoginCredentials): Promise<AuthSession> {
    if (!navigator.onLine) {
      throw new Error(
        'Internet is required for the first sign-in. Connect and try again.',
      )
    }

    try {
      const { data } = await apiClient.post<ApiLoginResponse>(
        API_ENDPOINTS.login,
        {
          email: credentials.email,
          password: credentials.password,
          device_name: credentials.deviceName ?? AUTH_DEVICE_NAME,
        },
      )

      const identity = mapApiUser(data.user)
      const session: AuthSession = {
        token: data.token,
        userId: identity.userId,
        email: identity.email,
        name: identity.name,
        loggedInAt: nowIso(),
      }

      persistSession(session)
      await ensureLocalDatabase()
      return session
    } catch (error) {
      throw new Error(getLoginErrorMessage(error))
    }
  },

  /** Clears the Sanctum token after 401 but keeps identity so offline work continues. */
  invalidateToken(): AuthSession | null {
    const session = readStoredSession()
    if (!session) return null

    const next: AuthSession = { ...session, token: null }
    persistSession(next)
    return next
  },

  async logout(): Promise<void> {
    const session = readStoredSession()

    try {
      if (session?.token && navigator.onLine) {
        await apiClient.post(API_ENDPOINTS.logout)
      }
    } catch {
      // Always clear local auth even if revoke fails.
    } finally {
      clearSession()
    }
  },

  clearLocalSession(): void {
    clearSession()
  },
}

import axios from 'axios'

import { STORAGE_KEYS } from '@/constants/storage-keys'
import { AUTH_UNAUTHORIZED_EVENT } from '@/lib/auth/constants'

const baseURL =
  import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000/api'

export { AUTH_UNAUTHORIZED_EVENT }

export const apiClient = axios.create({
  baseURL,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
  timeout: 10_000,
})

function readToken(): string | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.authSession)
    if (!raw) return null
    const session = JSON.parse(raw) as { token?: string | null }
    return session.token ?? null
  } catch {
    return null
  }
}

apiClient.interceptors.request.use((config) => {
  const token = readToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = axios.isAxiosError(error) ? error.response?.status : undefined
    const url = axios.isAxiosError(error) ? error.config?.url : undefined
    const isLoginRequest = Boolean(url?.includes('/login'))

    // Soft 401: never wipe IndexedDB. Auth layer clears the token and asks to re-login for sync.
    if (status === 401 && !isLoginRequest) {
      window.dispatchEvent(new CustomEvent(AUTH_UNAUTHORIZED_EVENT))
    }

    return Promise.reject(error)
  },
)

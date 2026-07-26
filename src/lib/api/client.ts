import axios from 'axios'

import { STORAGE_KEYS } from '@/constants/storage-keys'

const baseURL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api'

export const apiClient = axios.create({
  baseURL,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(STORAGE_KEYS.authToken)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

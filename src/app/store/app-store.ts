import { create } from 'zustand'

import type { SyncEngineStatus } from '@/types/sync'

interface AppState {
  isOnline: boolean
  syncStatus: SyncEngineStatus
  pendingSyncCount: number
  lastSyncAt: string | null
  syncPausedForAuth: boolean
  lastSyncError: string | null
  setOnline: (isOnline: boolean) => void
  setSyncState: (payload: {
    syncStatus: SyncEngineStatus
    pendingSyncCount: number
    lastSyncAt?: string | null
    syncPausedForAuth?: boolean
    lastSyncError?: string | null
  }) => void
}

export const useAppStore = create<AppState>((set) => ({
  isOnline: typeof navigator === 'undefined' ? true : navigator.onLine,
  syncStatus: 'idle',
  pendingSyncCount: 0,
  lastSyncAt: null,
  syncPausedForAuth: false,
  lastSyncError: null,
  setOnline: (isOnline) => set({ isOnline }),
  setSyncState: (payload) =>
    set((state) => ({
      syncStatus: payload.syncStatus,
      pendingSyncCount: payload.pendingSyncCount,
      lastSyncAt:
        payload.lastSyncAt === undefined
          ? state.lastSyncAt
          : payload.lastSyncAt,
      syncPausedForAuth:
        payload.syncPausedForAuth === undefined
          ? state.syncPausedForAuth
          : payload.syncPausedForAuth,
      lastSyncError:
        payload.lastSyncError === undefined
          ? state.lastSyncError
          : payload.lastSyncError,
    })),
}))

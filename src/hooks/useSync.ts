import { useEffect } from 'react'

import { useAppStore } from '@/app/store/app-store'
import { useAuthStore } from '@/app/store/auth-store'
import { STORAGE_KEYS } from '@/constants/storage-keys'
import { syncEngine } from '@/sync'

const AUTO_SYNC_INTERVAL_MS = 30_000

/**
 * Auto-sync when: logged in + online + valid token.
 * Manual Sync Now remains available for retries.
 */
export function useSync(): void {
  const isOnline = useAppStore((state) => state.isOnline)
  const setSyncState = useAppStore((state) => state.setSyncState)
  const hasToken = useAuthStore((state) => state.hasToken)
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const needsReauth = useAuthStore((state) => state.needsReauth)

  useEffect(() => {
    const unsubscribe = syncEngine.subscribe(
      ({ status, pendingCount, lastError, pausedForAuth }) => {
        setSyncState({
          syncStatus: status,
          pendingSyncCount: pendingCount,
          lastSyncAt: localStorage.getItem(STORAGE_KEYS.lastSyncAt),
          syncPausedForAuth: pausedForAuth,
          lastSyncError: lastError,
        })
      },
    )

    return unsubscribe
  }, [setSyncState])

  useEffect(() => {
    if (!isAuthenticated || !hasToken || needsReauth || !isOnline) return

    void syncEngine.runAuto()
    const intervalId = window.setInterval(() => {
      void syncEngine.runAuto()
    }, AUTO_SYNC_INTERVAL_MS)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [isAuthenticated, hasToken, needsReauth, isOnline])
}

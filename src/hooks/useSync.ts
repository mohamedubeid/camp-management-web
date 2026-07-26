import { useEffect } from 'react'

import { useAppStore } from '@/app/store/app-store'
import { STORAGE_KEYS } from '@/constants/storage-keys'
import { syncEngine } from '@/sync'

export function useSync(): void {
  const isOnline = useAppStore((state) => state.isOnline)
  const setSyncState = useAppStore((state) => state.setSyncState)

  useEffect(() => {
    const unsubscribe = syncEngine.subscribe(({ status, pendingCount }) => {
      setSyncState({
        syncStatus: status,
        pendingSyncCount: pendingCount,
        lastSyncAt: localStorage.getItem(STORAGE_KEYS.lastSyncAt),
      })
    })

    return unsubscribe
  }, [setSyncState])

  useEffect(() => {
    if (!isOnline) return

    void syncEngine.run()
    const intervalId = window.setInterval(() => {
      void syncEngine.run()
    }, 30_000)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [isOnline])
}

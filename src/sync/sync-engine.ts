import { apiClient } from '@/lib/api'
import { API_ENDPOINTS } from '@/lib/api/endpoints'
import { STORAGE_KEYS } from '@/constants/storage-keys'
import { syncQueueRepository } from '@/repositories/sync-queue.repository'
import type { SyncEngineStatus } from '@/types/sync'

let isSyncing = false
let status: SyncEngineStatus = 'idle'
let lastError: string | null = null

type StatusListener = (next: {
  status: SyncEngineStatus
  lastError: string | null
  pendingCount: number
}) => void

const listeners = new Set<StatusListener>()

async function notifyListeners(): Promise<void> {
  const pendingCount = await syncQueueRepository.countPending()
  for (const listener of listeners) {
    listener({ status, lastError, pendingCount })
  }
}

/**
 * Sync engine skeleton.
 * App shell + outbox live here; push/pull payloads will match the Laravel API later.
 * Business data stays in IndexedDB — the service worker only caches the app shell.
 */
export const syncEngine = {
  subscribe(listener: StatusListener): () => void {
    listeners.add(listener)
    void notifyListeners()
    return () => {
      listeners.delete(listener)
    }
  },

  getStatus(): SyncEngineStatus {
    return status
  },

  async getPendingCount(): Promise<number> {
    return syncQueueRepository.countPending()
  },

  async run(): Promise<void> {
    if (isSyncing || !navigator.onLine) return

    isSyncing = true
    status = 'syncing'
    lastError = null
    await notifyListeners()

    const pending = await syncQueueRepository.listPending()

    try {
      if (pending.length > 0) {
        await apiClient.post(API_ENDPOINTS.syncPush, {
          operations: pending,
        })

        for (const item of pending) {
          await syncQueueRepository.remove(item.id)
        }
      }

      await apiClient.get(API_ENDPOINTS.syncPull)
      localStorage.setItem(STORAGE_KEYS.lastSyncAt, new Date().toISOString())
      status = 'idle'
      lastError = null
    } catch (error) {
      // Keep the UI usable when the API is not available yet.
      if (pending.length === 0) {
        status = 'idle'
        lastError = null
      } else {
        status = 'error'
        lastError =
          error instanceof Error ? error.message : 'Synchronization failed'
      }
    } finally {
      isSyncing = false
      await notifyListeners()
    }
  },
}

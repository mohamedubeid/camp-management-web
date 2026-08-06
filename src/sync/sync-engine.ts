import axios from 'axios'

import { apiClient } from '@/lib/api'
import { API_ENDPOINTS } from '@/lib/api/endpoints'
import { STORAGE_KEYS } from '@/constants/storage-keys'
import { applyPullSnapshot, markEntitiesSynced } from '@/lib/sync/apply-pull'
import { keysToSnake } from '@/lib/sync/case-map'
import { authService } from '@/services/auth.service'
import { syncQueueRepository } from '@/repositories/sync-queue.repository'
import type { SyncEngineStatus, SyncQueueItem } from '@/types/sync'

let isSyncing = false
let status: SyncEngineStatus = 'idle'
let lastError: string | null = null
/** When true, auto-sync is paused until login restores a valid token. */
let pausedForAuth = false

type StatusListener = (next: {
  status: SyncEngineStatus
  lastError: string | null
  pendingCount: number
  pausedForAuth: boolean
}) => void

const listeners = new Set<StatusListener>()

async function notifyListeners(): Promise<void> {
  const pendingCount = await syncQueueRepository.countPending()
  for (const listener of listeners) {
    listener({ status, lastError, pendingCount, pausedForAuth })
  }
}

function canAutoSync(): boolean {
  return (
    navigator.onLine &&
    authService.hasToken() &&
    !pausedForAuth &&
    !isSyncing
  )
}

function toWireOperation(item: SyncQueueItem): Record<string, unknown> {
  return {
    id: item.id,
    entity_type: item.entityType,
    entity_id: item.entityId,
    operation: item.operation,
    payload: keysToSnake(item.payload),
    created_at: item.createdAt,
    attempts: item.attempts,
    last_error: item.lastError,
    status: item.status,
  }
}

type PushResponse = {
  accepted?: number
  accepted_ids?: string[]
  failed?: Array<{ id: string; error: string }>
}

/**
 * Sync engine: push outbox + pull when online with a valid Sanctum token.
 * Business data stays in IndexedDB. The service worker only caches the app shell.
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

  isPausedForAuth(): boolean {
    return pausedForAuth
  },

  async getPendingCount(): Promise<number> {
    return syncQueueRepository.countPending()
  },

  pause(reason: 'unauthorized' | 'logout' = 'unauthorized'): void {
    pausedForAuth = reason === 'unauthorized'
    status = reason === 'unauthorized' ? 'auth_required' : 'paused'
    lastError =
      reason === 'unauthorized'
        ? 'Session expired. Sign in again to synchronize.'
        : null
    void notifyListeners()
  },

  resumeAfterLogin(): void {
    pausedForAuth = false
    if (status === 'auth_required' || status === 'paused') {
      status = 'idle'
    }
    lastError = null
    void notifyListeners()
  },

  /**
   * Run sync when online + logged in + token present.
   * Manual Sync Now and auto-sync both use this.
   */
  async run(options?: { reason?: 'auto' | 'manual' | 'login' }): Promise<void> {
    const reason = options?.reason ?? 'manual'

    if (reason === 'login') {
      pausedForAuth = false
    }

    if (!navigator.onLine) {
      status = 'idle'
      lastError = null
      await notifyListeners()
      return
    }

    if (!authService.hasToken()) {
      status = 'auth_required'
      lastError = 'Sign in to synchronize pending changes.'
      pausedForAuth = true
      await notifyListeners()
      return
    }

    if (pausedForAuth && reason === 'auto') {
      return
    }

    if (isSyncing) return

    isSyncing = true
    status = 'syncing'
    lastError = null
    await notifyListeners()

    const pending = await syncQueueRepository.listPending()

    try {
      if (pending.length > 0) {
        const { data } = await apiClient.post<PushResponse>(
          API_ENDPOINTS.syncPush,
          { operations: pending.map(toWireOperation) },
        )

        const acceptedIds = new Set(data.accepted_ids ?? [])
        const failedIds = new Set((data.failed ?? []).map((f) => f.id))

        for (const item of pending) {
          if (failedIds.has(item.id)) continue
          // Prefer accepted_ids; fall back to clearing all when server only returns count.
          if (acceptedIds.size > 0 && !acceptedIds.has(item.id)) continue

          await syncQueueRepository.remove(item.id)
          await markEntitiesSynced(item.entityType, item.entityId)
        }

        if ((data.failed?.length ?? 0) > 0 && acceptedIds.size === 0) {
          const first = data.failed![0]
          throw new Error(first.error || 'Synchronization failed')
        }
      }

      const since = localStorage.getItem(STORAGE_KEYS.lastSyncAt)
      const { data: pullData } = await apiClient.get(API_ENDPOINTS.syncPull, {
        params: since ? { since } : undefined,
      })

      await applyPullSnapshot(pullData)

      localStorage.setItem(
        STORAGE_KEYS.lastSyncAt,
        pullData.synced_at ?? pullData.syncedAt ?? new Date().toISOString(),
      )
      pausedForAuth = false
      status = 'idle'
      lastError = null
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        // Interceptor also fires AUTH_UNAUTHORIZED_EVENT; keep queue intact.
        pausedForAuth = true
        status = 'auth_required'
        lastError = 'Session expired. Sign in again to synchronize.'
      } else if (!error || (axios.isAxiosError(error) && !error.response)) {
        // API unreachable — keep token; retry later. Don't fail hard if queue empty.
        status = pending.length > 0 ? 'error' : 'idle'
        lastError =
          pending.length > 0
            ? 'Could not reach the server. Changes stay queued locally.'
            : null
      } else {
        status = pending.length > 0 ? 'error' : 'idle'
        lastError =
          pending.length > 0
            ? error instanceof Error
              ? error.message
              : 'Synchronization failed'
            : null
      }
    } finally {
      isSyncing = false
      await notifyListeners()
    }
  },

  /** Used by auto-sync hook — no-ops when offline, no token, or paused for auth. */
  async runAuto(): Promise<void> {
    if (!canAutoSync()) return
    await syncEngine.run({ reason: 'auto' })
  },
}

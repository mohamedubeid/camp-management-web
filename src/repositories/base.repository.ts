import type { SyncMeta } from '@/types/entities'
import type { SyncEntityType, SyncOperation } from '@/types/sync'
import { createId, nowIso } from '@/lib/utils'
import { syncQueueRepository } from '@/repositories/sync-queue.repository'

export function createSyncMeta(): SyncMeta {
  const timestamp = nowIso()
  return {
    createdAt: timestamp,
    updatedAt: timestamp,
    deletedAt: null,
    syncStatus: 'pending',
  }
}

export function touchSyncMeta(existing: SyncMeta): SyncMeta {
  return {
    ...existing,
    updatedAt: nowIso(),
    syncStatus: 'pending',
  }
}

export async function enqueueSyncOp(params: {
  entityType: SyncEntityType
  entityId: string
  operation: SyncOperation
  payload: unknown
}): Promise<void> {
  await syncQueueRepository.enqueue({
    id: createId(),
    entityType: params.entityType,
    entityId: params.entityId,
    operation: params.operation,
    payload: params.payload,
    createdAt: nowIso(),
    attempts: 0,
    lastError: null,
    status: 'pending',
  })
}

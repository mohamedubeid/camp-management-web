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

/** Only sync metadata — never spread the full entity (that would wipe `...patch`). */
export function touchSyncMeta(existing: SyncMeta): SyncMeta {
  return {
    createdAt: existing.createdAt,
    updatedAt: nowIso(),
    deletedAt: existing.deletedAt,
    syncStatus: 'pending',
  }
}

/** Ensures update/delete targets an existing, non-deleted row. */
export function assertActiveEntity<T extends { deletedAt: string | null }>(
  existing: T | undefined,
  entityLabel: string,
): T {
  if (!existing || existing.deletedAt) {
    throw new Error(`${entityLabel} not found or already deleted`)
  }
  return existing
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

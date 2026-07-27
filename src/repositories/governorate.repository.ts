import { db } from '@/lib/db'
import { createId } from '@/lib/utils'
import type { EntityInput, Governorate } from '@/types/entities'
import {
  assertActiveEntity,
  createSyncMeta,
  enqueueSyncOp,
  touchSyncMeta,
} from '@/repositories/base.repository'

export type GovernorateInput = EntityInput<Governorate>

export const governorateRepository = {
  async listActive(): Promise<Governorate[]> {
    return db.governorates
      .filter((row) => row.deletedAt === null)
      .toArray()
  },

  async getById(id: string): Promise<Governorate | undefined> {
    return db.governorates.get(id)
  },

  async create(input: GovernorateInput): Promise<Governorate> {
    const row: Governorate = {
      id: createId(),
      ...input,
      ...createSyncMeta(),
    }

    await db.transaction('rw', db.governorates, db.sync_queue, async () => {
      await db.governorates.add(row)
      await enqueueSyncOp({
        entityType: 'governorates',
        entityId: row.id,
        operation: 'create',
        payload: row,
      })
    })

    return row
  },

  async update(
    id: string,
    patch: Partial<GovernorateInput>,
  ): Promise<Governorate> {
    const existing = assertActiveEntity(
      await db.governorates.get(id),
      'Governorate',
    )

    const updated: Governorate = {
      ...existing,
      ...patch,
      ...touchSyncMeta(existing),
      id: existing.id,
      createdAt: existing.createdAt,
    }

    await db.transaction('rw', db.governorates, db.sync_queue, async () => {
      await db.governorates.put(updated)
      await enqueueSyncOp({
        entityType: 'governorates',
        entityId: updated.id,
        operation: 'update',
        payload: updated,
      })
    })

    return updated
  },

  async softDelete(id: string): Promise<void> {
    const existing = await db.governorates.get(id)
    if (!existing || existing.deletedAt) return

    const deleted: Governorate = {
      ...existing,
      ...touchSyncMeta(existing),
      deletedAt: new Date().toISOString(),
      createdAt: existing.createdAt,
      id: existing.id,
    }

    await db.transaction('rw', db.governorates, db.sync_queue, async () => {
      await db.governorates.put(deleted)
      await enqueueSyncOp({
        entityType: 'governorates',
        entityId: deleted.id,
        operation: 'delete',
        payload: { id: deleted.id },
      })
    })
  },
}

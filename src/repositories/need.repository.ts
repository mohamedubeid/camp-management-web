import { db } from '@/lib/db'
import { createId } from '@/lib/utils'
import type { EntityInput, Need } from '@/types/entities'
import {
  assertActiveEntity,
  createSyncMeta,
  enqueueSyncOp,
  touchSyncMeta,
} from '@/repositories/base.repository'

export type NeedInput = EntityInput<Need>

export const needRepository = {
  async listActive(): Promise<Need[]> {
    return db.needs.filter((row) => row.deletedAt === null).toArray()
  },

  async listByDisabilityType(disabilityTypeId: string): Promise<Need[]> {
    return db.needs
      .where('disabilityTypeId')
      .equals(disabilityTypeId)
      .filter((row) => row.deletedAt === null)
      .toArray()
  },

  async getById(id: string): Promise<Need | undefined> {
    return db.needs.get(id)
  },

  async create(input: NeedInput): Promise<Need> {
    const row: Need = {
      id: createId(),
      ...input,
      ...createSyncMeta(),
    }

    await db.transaction('rw', db.needs, db.sync_queue, async () => {
      await db.needs.add(row)
      await enqueueSyncOp({
        entityType: 'needs',
        entityId: row.id,
        operation: 'create',
        payload: row,
      })
    })

    return row
  },

  async update(id: string, patch: Partial<NeedInput>): Promise<Need> {
    const existing = assertActiveEntity(await db.needs.get(id), 'Need')

    const updated: Need = {
      ...existing,
      ...patch,
      ...touchSyncMeta(existing),
      id: existing.id,
      createdAt: existing.createdAt,
    }

    await db.transaction('rw', db.needs, db.sync_queue, async () => {
      await db.needs.put(updated)
      await enqueueSyncOp({
        entityType: 'needs',
        entityId: updated.id,
        operation: 'update',
        payload: updated,
      })
    })

    return updated
  },

  async softDelete(id: string): Promise<void> {
    const existing = await db.needs.get(id)
    if (!existing || existing.deletedAt) return

    await db.transaction('rw', db.needs, db.sync_queue, async () => {
      await db.needs.delete(id)
      await enqueueSyncOp({
        entityType: 'needs',
        entityId: id,
        operation: 'delete',
        payload: { id },
      })
    })
  },
}

import { db } from '@/lib/db'
import { createId } from '@/lib/utils'
import type { Camp, EntityInput } from '@/types/entities'
import {
  createSyncMeta,
  enqueueSyncOp,
  touchSyncMeta,
} from '@/repositories/base.repository'

export type CampInput = EntityInput<Camp>

export const campRepository = {
  async listActive(): Promise<Camp[]> {
    return db.camps.filter((camp) => camp.deletedAt === null).toArray()
  },

  async getById(id: string): Promise<Camp | undefined> {
    return db.camps.get(id)
  },

  async create(input: CampInput): Promise<Camp> {
    const camp: Camp = {
      id: createId(),
      ...input,
      ...createSyncMeta(),
    }

    await db.transaction('rw', db.camps, db.sync_queue, async () => {
      await db.camps.add(camp)
      await enqueueSyncOp({
        entityType: 'camps',
        entityId: camp.id,
        operation: 'create',
        payload: camp,
      })
    })

    return camp
  },

  async update(id: string, patch: Partial<CampInput>): Promise<Camp | undefined> {
    const existing = await db.camps.get(id)
    if (!existing || existing.deletedAt) return undefined

    const updated: Camp = {
      ...existing,
      ...patch,
      ...touchSyncMeta(existing),
      id: existing.id,
      createdAt: existing.createdAt,
    }

    await db.transaction('rw', db.camps, db.sync_queue, async () => {
      await db.camps.put(updated)
      await enqueueSyncOp({
        entityType: 'camps',
        entityId: updated.id,
        operation: 'update',
        payload: updated,
      })
    })

    return updated
  },

  async softDelete(id: string): Promise<void> {
    const existing = await db.camps.get(id)
    if (!existing || existing.deletedAt) return

    const deleted: Camp = {
      ...existing,
      ...touchSyncMeta(existing),
      deletedAt: new Date().toISOString(),
      createdAt: existing.createdAt,
      id: existing.id,
    }

    await db.transaction('rw', db.camps, db.sync_queue, async () => {
      await db.camps.put(deleted)
      await enqueueSyncOp({
        entityType: 'camps',
        entityId: deleted.id,
        operation: 'delete',
        payload: { id: deleted.id },
      })
    })
  },
}

import { db } from '@/lib/db'
import { createId } from '@/lib/utils'
import type { EntityInput, Family } from '@/types/entities'
import {
  createSyncMeta,
  enqueueSyncOp,
  touchSyncMeta,
} from '@/repositories/base.repository'

export type FamilyInput = EntityInput<Family>

export const familyRepository = {
  async listActive(): Promise<Family[]> {
    return db.families.filter((family) => family.deletedAt === null).toArray()
  },

  async listBySection(sectionId: string): Promise<Family[]> {
    return db.families
      .where('sectionId')
      .equals(sectionId)
      .filter((family) => family.deletedAt === null)
      .toArray()
  },

  async getById(id: string): Promise<Family | undefined> {
    return db.families.get(id)
  },

  async create(input: FamilyInput): Promise<Family> {
    const family: Family = {
      id: createId(),
      ...input,
      ...createSyncMeta(),
    }

    await db.transaction('rw', db.families, db.sync_queue, async () => {
      await db.families.add(family)
      await enqueueSyncOp({
        entityType: 'families',
        entityId: family.id,
        operation: 'create',
        payload: family,
      })
    })

    return family
  },

  async update(
    id: string,
    patch: Partial<FamilyInput>,
  ): Promise<Family | undefined> {
    const existing = await db.families.get(id)
    if (!existing || existing.deletedAt) return undefined

    const updated: Family = {
      ...existing,
      ...patch,
      ...touchSyncMeta(existing),
      id: existing.id,
      createdAt: existing.createdAt,
    }

    await db.transaction('rw', db.families, db.sync_queue, async () => {
      await db.families.put(updated)
      await enqueueSyncOp({
        entityType: 'families',
        entityId: updated.id,
        operation: 'update',
        payload: updated,
      })
    })

    return updated
  },

  async softDelete(id: string): Promise<void> {
    const existing = await db.families.get(id)
    if (!existing || existing.deletedAt) return

    const deleted: Family = {
      ...existing,
      ...touchSyncMeta(existing),
      deletedAt: new Date().toISOString(),
      createdAt: existing.createdAt,
      id: existing.id,
    }

    await db.transaction('rw', db.families, db.sync_queue, async () => {
      await db.families.put(deleted)
      await enqueueSyncOp({
        entityType: 'families',
        entityId: deleted.id,
        operation: 'delete',
        payload: { id: deleted.id },
      })
    })
  },
}

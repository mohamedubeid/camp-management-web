import { db } from '@/lib/db'
import { createId } from '@/lib/utils'
import type { EntityInput, Family } from '@/types/entities'
import {
  assertActiveEntity,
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

  async update(id: string, patch: Partial<FamilyInput>): Promise<Family> {
    const existing = assertActiveEntity(await db.families.get(id), 'Family')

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

  async listArchived(): Promise<Family[]> {
    return db.families
      .filter((family) => family.deletedAt !== null)
      .toArray()
  },

  async restore(id: string): Promise<Family> {
    const existing = await db.families.get(id)
    if (!existing) {
      throw new Error('families.notFound')
    }
    if (!existing.deletedAt) {
      return existing
    }

    const restored: Family = {
      ...existing,
      ...touchSyncMeta(existing),
      deletedAt: null,
      createdAt: existing.createdAt,
      id: existing.id,
    }

    await db.transaction('rw', db.families, db.sync_queue, async () => {
      await db.families.put(restored)
      await enqueueSyncOp({
        entityType: 'families',
        entityId: restored.id,
        operation: 'update',
        payload: restored,
      })
    })

    return restored
  },

  async hardDelete(id: string): Promise<void> {
    const existing = await db.families.get(id)
    if (!existing) return

    await db.transaction('rw', db.families, db.sync_queue, async () => {
      await db.families.delete(id)
      await enqueueSyncOp({
        entityType: 'families',
        entityId: id,
        operation: 'delete',
        // force: permanent purge on server (not soft-delete / archive).
        payload: { id, force: true },
      })
    })
  },
}

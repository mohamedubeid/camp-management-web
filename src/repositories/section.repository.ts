import { db } from '@/lib/db'
import { createId } from '@/lib/utils'
import type { EntityInput, Section } from '@/types/entities'
import {
  createSyncMeta,
  enqueueSyncOp,
  touchSyncMeta,
} from '@/repositories/base.repository'

export type SectionInput = EntityInput<Section>

export const sectionRepository = {
  async listActive(): Promise<Section[]> {
    return db.sections.filter((section) => section.deletedAt === null).toArray()
  },

  async listByCamp(campId: string): Promise<Section[]> {
    return db.sections
      .where('campId')
      .equals(campId)
      .filter((section) => section.deletedAt === null)
      .toArray()
  },

  async getById(id: string): Promise<Section | undefined> {
    return db.sections.get(id)
  },

  async create(input: SectionInput): Promise<Section> {
    const section: Section = {
      id: createId(),
      ...input,
      ...createSyncMeta(),
    }

    await db.transaction('rw', db.sections, db.sync_queue, async () => {
      await db.sections.add(section)
      await enqueueSyncOp({
        entityType: 'sections',
        entityId: section.id,
        operation: 'create',
        payload: section,
      })
    })

    return section
  },

  async update(
    id: string,
    patch: Partial<SectionInput>,
  ): Promise<Section | undefined> {
    const existing = await db.sections.get(id)
    if (!existing || existing.deletedAt) return undefined

    const updated: Section = {
      ...existing,
      ...patch,
      ...touchSyncMeta(existing),
      id: existing.id,
      createdAt: existing.createdAt,
    }

    await db.transaction('rw', db.sections, db.sync_queue, async () => {
      await db.sections.put(updated)
      await enqueueSyncOp({
        entityType: 'sections',
        entityId: updated.id,
        operation: 'update',
        payload: updated,
      })
    })

    return updated
  },

  async softDelete(id: string): Promise<void> {
    const existing = await db.sections.get(id)
    if (!existing || existing.deletedAt) return

    const deleted: Section = {
      ...existing,
      ...touchSyncMeta(existing),
      deletedAt: new Date().toISOString(),
      createdAt: existing.createdAt,
      id: existing.id,
    }

    await db.transaction('rw', db.sections, db.sync_queue, async () => {
      await db.sections.put(deleted)
      await enqueueSyncOp({
        entityType: 'sections',
        entityId: deleted.id,
        operation: 'delete',
        payload: { id: deleted.id },
      })
    })
  },
}

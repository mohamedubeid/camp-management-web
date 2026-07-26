import { db } from '@/lib/db'
import { createId } from '@/lib/utils'
import type { City, EntityInput } from '@/types/entities'
import {
  createSyncMeta,
  enqueueSyncOp,
  touchSyncMeta,
} from '@/repositories/base.repository'

export type CityInput = EntityInput<City>

export const cityRepository = {
  async listActive(): Promise<City[]> {
    return db.cities.filter((row) => row.deletedAt === null).toArray()
  },

  async listByGovernorate(governorateId: string): Promise<City[]> {
    return db.cities
      .where('governorateId')
      .equals(governorateId)
      .filter((row) => row.deletedAt === null)
      .toArray()
  },

  async getById(id: string): Promise<City | undefined> {
    return db.cities.get(id)
  },

  async create(input: CityInput): Promise<City> {
    const row: City = {
      id: createId(),
      ...input,
      ...createSyncMeta(),
    }

    await db.transaction('rw', db.cities, db.sync_queue, async () => {
      await db.cities.add(row)
      await enqueueSyncOp({
        entityType: 'cities',
        entityId: row.id,
        operation: 'create',
        payload: row,
      })
    })

    return row
  },

  async update(
    id: string,
    patch: Partial<CityInput>,
  ): Promise<City | undefined> {
    const existing = await db.cities.get(id)
    if (!existing || existing.deletedAt) return undefined

    const updated: City = {
      ...existing,
      ...patch,
      ...touchSyncMeta(existing),
      id: existing.id,
      createdAt: existing.createdAt,
    }

    await db.transaction('rw', db.cities, db.sync_queue, async () => {
      await db.cities.put(updated)
      await enqueueSyncOp({
        entityType: 'cities',
        entityId: updated.id,
        operation: 'update',
        payload: updated,
      })
    })

    return updated
  },

  async softDelete(id: string): Promise<void> {
    const existing = await db.cities.get(id)
    if (!existing || existing.deletedAt) return

    const deleted: City = {
      ...existing,
      ...touchSyncMeta(existing),
      deletedAt: new Date().toISOString(),
      createdAt: existing.createdAt,
      id: existing.id,
    }

    await db.transaction('rw', db.cities, db.sync_queue, async () => {
      await db.cities.put(deleted)
      await enqueueSyncOp({
        entityType: 'cities',
        entityId: deleted.id,
        operation: 'delete',
        payload: { id: deleted.id },
      })
    })
  },
}

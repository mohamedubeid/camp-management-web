import { db } from '@/lib/db'
import { createId } from '@/lib/utils'
import type {
  DisabilityType,
  Disease,
  EntityInput,
  SpecialCondition,
} from '@/types/entities'
import {
  createSyncMeta,
  enqueueSyncOp,
  touchSyncMeta,
} from '@/repositories/base.repository'

export type DiseaseInput = EntityInput<Disease>
export type DisabilityTypeInput = EntityInput<DisabilityType>
export type SpecialConditionInput = EntityInput<SpecialCondition>

export const diseaseRepository = {
  async listActive(): Promise<Disease[]> {
    return db.diseases.filter((row) => row.deletedAt === null).toArray()
  },

  async getById(id: string): Promise<Disease | undefined> {
    return db.diseases.get(id)
  },

  async create(input: DiseaseInput): Promise<Disease> {
    const row: Disease = { id: createId(), ...input, ...createSyncMeta() }
    await db.transaction('rw', db.diseases, db.sync_queue, async () => {
      await db.diseases.add(row)
      await enqueueSyncOp({
        entityType: 'diseases',
        entityId: row.id,
        operation: 'create',
        payload: row,
      })
    })
    return row
  },

  async update(
    id: string,
    patch: Partial<DiseaseInput>,
  ): Promise<Disease | undefined> {
    const existing = await db.diseases.get(id)
    if (!existing || existing.deletedAt) return undefined
    const updated: Disease = {
      ...existing,
      ...patch,
      ...touchSyncMeta(existing),
      id: existing.id,
      createdAt: existing.createdAt,
    }
    await db.transaction('rw', db.diseases, db.sync_queue, async () => {
      await db.diseases.put(updated)
      await enqueueSyncOp({
        entityType: 'diseases',
        entityId: updated.id,
        operation: 'update',
        payload: updated,
      })
    })
    return updated
  },

  async softDelete(id: string): Promise<void> {
    const existing = await db.diseases.get(id)
    if (!existing || existing.deletedAt) return
    const deleted: Disease = {
      ...existing,
      ...touchSyncMeta(existing),
      deletedAt: new Date().toISOString(),
      createdAt: existing.createdAt,
      id: existing.id,
    }
    await db.transaction('rw', db.diseases, db.sync_queue, async () => {
      await db.diseases.put(deleted)
      await enqueueSyncOp({
        entityType: 'diseases',
        entityId: deleted.id,
        operation: 'delete',
        payload: { id: deleted.id },
      })
    })
  },
}

export const disabilityTypeRepository = {
  async listActive(): Promise<DisabilityType[]> {
    return db.disability_types
      .filter((row) => row.deletedAt === null)
      .toArray()
  },

  async getById(id: string): Promise<DisabilityType | undefined> {
    return db.disability_types.get(id)
  },

  async create(input: DisabilityTypeInput): Promise<DisabilityType> {
    const row: DisabilityType = {
      id: createId(),
      ...input,
      ...createSyncMeta(),
    }
    await db.transaction('rw', db.disability_types, db.sync_queue, async () => {
      await db.disability_types.add(row)
      await enqueueSyncOp({
        entityType: 'disability_types',
        entityId: row.id,
        operation: 'create',
        payload: row,
      })
    })
    return row
  },

  async update(
    id: string,
    patch: Partial<DisabilityTypeInput>,
  ): Promise<DisabilityType | undefined> {
    const existing = await db.disability_types.get(id)
    if (!existing || existing.deletedAt) return undefined
    const updated: DisabilityType = {
      ...existing,
      ...patch,
      ...touchSyncMeta(existing),
      id: existing.id,
      createdAt: existing.createdAt,
    }
    await db.transaction('rw', db.disability_types, db.sync_queue, async () => {
      await db.disability_types.put(updated)
      await enqueueSyncOp({
        entityType: 'disability_types',
        entityId: updated.id,
        operation: 'update',
        payload: updated,
      })
    })
    return updated
  },

  async softDelete(id: string): Promise<void> {
    const existing = await db.disability_types.get(id)
    if (!existing || existing.deletedAt) return
    const deleted: DisabilityType = {
      ...existing,
      ...touchSyncMeta(existing),
      deletedAt: new Date().toISOString(),
      createdAt: existing.createdAt,
      id: existing.id,
    }
    await db.transaction('rw', db.disability_types, db.sync_queue, async () => {
      await db.disability_types.put(deleted)
      await enqueueSyncOp({
        entityType: 'disability_types',
        entityId: deleted.id,
        operation: 'delete',
        payload: { id: deleted.id },
      })
    })
  },
}

export const specialConditionRepository = {
  async listActive(): Promise<SpecialCondition[]> {
    return db.special_conditions
      .filter((row) => row.deletedAt === null)
      .toArray()
  },

  async getById(id: string): Promise<SpecialCondition | undefined> {
    return db.special_conditions.get(id)
  },

  async create(input: SpecialConditionInput): Promise<SpecialCondition> {
    const row: SpecialCondition = {
      id: createId(),
      ...input,
      ...createSyncMeta(),
    }
    await db.transaction(
      'rw',
      db.special_conditions,
      db.sync_queue,
      async () => {
        await db.special_conditions.add(row)
        await enqueueSyncOp({
          entityType: 'special_conditions',
          entityId: row.id,
          operation: 'create',
          payload: row,
        })
      },
    )
    return row
  },

  async update(
    id: string,
    patch: Partial<SpecialConditionInput>,
  ): Promise<SpecialCondition | undefined> {
    const existing = await db.special_conditions.get(id)
    if (!existing || existing.deletedAt) return undefined
    const updated: SpecialCondition = {
      ...existing,
      ...patch,
      ...touchSyncMeta(existing),
      id: existing.id,
      createdAt: existing.createdAt,
    }
    await db.transaction(
      'rw',
      db.special_conditions,
      db.sync_queue,
      async () => {
        await db.special_conditions.put(updated)
        await enqueueSyncOp({
          entityType: 'special_conditions',
          entityId: updated.id,
          operation: 'update',
          payload: updated,
        })
      },
    )
    return updated
  },

  async softDelete(id: string): Promise<void> {
    const existing = await db.special_conditions.get(id)
    if (!existing || existing.deletedAt) return
    const deleted: SpecialCondition = {
      ...existing,
      ...touchSyncMeta(existing),
      deletedAt: new Date().toISOString(),
      createdAt: existing.createdAt,
      id: existing.id,
    }
    await db.transaction(
      'rw',
      db.special_conditions,
      db.sync_queue,
      async () => {
        await db.special_conditions.put(deleted)
        await enqueueSyncOp({
          entityType: 'special_conditions',
          entityId: deleted.id,
          operation: 'delete',
          payload: { id: deleted.id },
        })
      },
    )
  },
}

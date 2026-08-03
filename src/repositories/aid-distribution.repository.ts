import { db } from '@/lib/db'
import { createId } from '@/lib/utils'
import type {
  AidDistribution,
  AidDistributionFamily,
  AidEntryStatus,
  EntityInput,
} from '@/types/entities'
import {
  assertActiveEntity,
  createSyncMeta,
  enqueueSyncOp,
  touchSyncMeta,
} from '@/repositories/base.repository'

export type AidDistributionInput = EntityInput<AidDistribution>
export type AidDistributionFamilyInput = EntityInput<AidDistributionFamily>

export const aidDistributionRepository = {
  async listActive(): Promise<AidDistribution[]> {
    return db.aid_distributions
      .filter((row) => row.deletedAt === null)
      .toArray()
  },

  async getById(id: string): Promise<AidDistribution | undefined> {
    return db.aid_distributions.get(id)
  },

  async create(input: AidDistributionInput): Promise<AidDistribution> {
    const row: AidDistribution = {
      id: createId(),
      ...input,
      ...createSyncMeta(),
    }

    await db.transaction(
      'rw',
      db.aid_distributions,
      db.sync_queue,
      async () => {
        await db.aid_distributions.add(row)
        await enqueueSyncOp({
          entityType: 'aid_distributions',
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
    patch: Partial<AidDistributionInput>,
  ): Promise<AidDistribution> {
    const existing = assertActiveEntity(
      await db.aid_distributions.get(id),
      'AidDistribution',
    )

    const updated: AidDistribution = {
      ...existing,
      ...patch,
      ...touchSyncMeta(existing),
      id: existing.id,
      createdAt: existing.createdAt,
    }

    await db.transaction(
      'rw',
      db.aid_distributions,
      db.sync_queue,
      async () => {
        await db.aid_distributions.put(updated)
        await enqueueSyncOp({
          entityType: 'aid_distributions',
          entityId: updated.id,
          operation: 'update',
          payload: updated,
        })
      },
    )

    return updated
  },

  async softDelete(id: string): Promise<void> {
    const existing = await db.aid_distributions.get(id)
    if (!existing || existing.deletedAt) return

    const deleted: AidDistribution = {
      ...existing,
      ...touchSyncMeta(existing),
      deletedAt: new Date().toISOString(),
      createdAt: existing.createdAt,
      id: existing.id,
    }

    const entries = await db.aid_distribution_families
      .where('distributionId')
      .equals(id)
      .filter((entry) => entry.deletedAt === null)
      .toArray()

    await db.transaction(
      'rw',
      db.aid_distributions,
      db.aid_distribution_families,
      db.sync_queue,
      async () => {
        await db.aid_distributions.put(deleted)
        await enqueueSyncOp({
          entityType: 'aid_distributions',
          entityId: deleted.id,
          operation: 'delete',
          payload: { id: deleted.id },
        })

        for (const entry of entries) {
          const soft: AidDistributionFamily = {
            ...entry,
            ...touchSyncMeta(entry),
            deletedAt: new Date().toISOString(),
            createdAt: entry.createdAt,
            id: entry.id,
          }
          await db.aid_distribution_families.put(soft)
          await enqueueSyncOp({
            entityType: 'aid_distribution_families',
            entityId: soft.id,
            operation: 'delete',
            payload: { id: soft.id },
          })
        }
      },
    )
  },

  async listEntries(distributionId: string): Promise<AidDistributionFamily[]> {
    return db.aid_distribution_families
      .where('distributionId')
      .equals(distributionId)
      .filter((entry) => entry.deletedAt === null)
      .toArray()
  },

  async listAllActiveEntries(): Promise<AidDistributionFamily[]> {
    return db.aid_distribution_families
      .filter((entry) => entry.deletedAt === null)
      .toArray()
  },

  async addFamilies(
    distributionId: string,
    familyIds: string[],
  ): Promise<AidDistributionFamily[]> {
    assertActiveEntity(
      await db.aid_distributions.get(distributionId),
      'AidDistribution',
    )

    const existing = await this.listEntries(distributionId)
    const existingFamilyIds = new Set(existing.map((entry) => entry.familyId))
    const toAdd = familyIds.filter((familyId) => !existingFamilyIds.has(familyId))

    const created: AidDistributionFamily[] = toAdd.map((familyId) => ({
      id: createId(),
      distributionId,
      familyId,
      status: 'PENDING' as const,
      receivedAt: null,
      receivedBy: null,
      notes: null,
      ...createSyncMeta(),
    }))

    if (created.length === 0) return []

    await db.transaction(
      'rw',
      db.aid_distribution_families,
      db.sync_queue,
      async () => {
        await db.aid_distribution_families.bulkAdd(created)
        for (const row of created) {
          await enqueueSyncOp({
            entityType: 'aid_distribution_families',
            entityId: row.id,
            operation: 'create',
            payload: row,
          })
        }
      },
    )

    return created
  },

  async removeEntry(entryId: string): Promise<void> {
    const existing = await db.aid_distribution_families.get(entryId)
    if (!existing || existing.deletedAt) return

    const deleted: AidDistributionFamily = {
      ...existing,
      ...touchSyncMeta(existing),
      deletedAt: new Date().toISOString(),
      createdAt: existing.createdAt,
      id: existing.id,
    }

    await db.transaction(
      'rw',
      db.aid_distribution_families,
      db.sync_queue,
      async () => {
        await db.aid_distribution_families.put(deleted)
        await enqueueSyncOp({
          entityType: 'aid_distribution_families',
          entityId: deleted.id,
          operation: 'delete',
          payload: { id: deleted.id },
        })
      },
    )
  },

  async updateEntry(
    entryId: string,
    patch: Partial<
      Pick<
        AidDistributionFamily,
        'status' | 'receivedAt' | 'receivedBy' | 'notes'
      >
    >,
  ): Promise<AidDistributionFamily> {
    const existing = assertActiveEntity(
      await db.aid_distribution_families.get(entryId),
      'AidDistributionFamily',
    )

    const updated: AidDistributionFamily = {
      ...existing,
      ...patch,
      ...touchSyncMeta(existing),
      id: existing.id,
      createdAt: existing.createdAt,
    }

    await db.transaction(
      'rw',
      db.aid_distribution_families,
      db.sync_queue,
      async () => {
        await db.aid_distribution_families.put(updated)
        await enqueueSyncOp({
          entityType: 'aid_distribution_families',
          entityId: updated.id,
          operation: 'update',
          payload: updated,
        })
      },
    )

    return updated
  },

  async setEntryStatus(
    entryId: string,
    status: AidEntryStatus,
    receivedBy?: string | null,
  ): Promise<AidDistributionFamily> {
    const now = new Date().toISOString()
    if (status === 'RECEIVED') {
      return this.updateEntry(entryId, {
        status,
        receivedAt: now,
        receivedBy: receivedBy ?? null,
      })
    }
    return this.updateEntry(entryId, {
      status,
      receivedAt: null,
      receivedBy: null,
    })
  },
}

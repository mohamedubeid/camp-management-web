import {
  aidDistributionRepository,
  type AidDistributionInput,
} from '@/repositories/aid-distribution.repository'
import type {
  AidDistribution,
  AidDistributionFamily,
  AidEntryStatus,
} from '@/types/entities'

export type AidDistributionSummary = AidDistribution & {
  familyCount: number
  receivedCount: number
  pendingCount: number
}

export type FamilyReceivedAid = {
  entry: AidDistributionFamily
  distribution: AidDistribution
}

export const aidDistributionService = {
  async list(): Promise<AidDistribution[]> {
    const rows = await aidDistributionRepository.listActive()
    return rows.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  },

  async listSummaries(): Promise<AidDistributionSummary[]> {
    const [distributions, entries] = await Promise.all([
      aidDistributionRepository.listActive(),
      aidDistributionRepository.listAllActiveEntries(),
    ])

    const byDistribution = new Map<string, AidDistributionFamily[]>()
    for (const entry of entries) {
      const list = byDistribution.get(entry.distributionId) ?? []
      list.push(entry)
      byDistribution.set(entry.distributionId, list)
    }

    return distributions
      .map((distribution) => {
        const list = byDistribution.get(distribution.id) ?? []
        return {
          ...distribution,
          familyCount: list.length,
          receivedCount: list.filter((entry) => entry.status === 'RECEIVED')
            .length,
          pendingCount: list.filter((entry) => entry.status === 'PENDING')
            .length,
        }
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  },

  async getById(id: string): Promise<AidDistribution | undefined> {
    const row = await aidDistributionRepository.getById(id)
    if (!row || row.deletedAt) return undefined
    return row
  },

  async create(input: AidDistributionInput): Promise<AidDistribution> {
    return aidDistributionRepository.create(input)
  },

  async update(
    id: string,
    patch: Partial<AidDistributionInput>,
  ): Promise<AidDistribution> {
    return aidDistributionRepository.update(id, patch)
  },

  async softDelete(id: string): Promise<void> {
    await aidDistributionRepository.softDelete(id)
  },

  async listEntries(distributionId: string): Promise<AidDistributionFamily[]> {
    return aidDistributionRepository.listEntries(distributionId)
  },

  async listReceivedForFamily(
    familyId: string,
  ): Promise<FamilyReceivedAid[]> {
    const entries = await aidDistributionRepository.listEntriesByFamily(
      familyId,
    )
    const received = entries.filter((entry) => entry.status === 'RECEIVED')
    if (received.length === 0) return []

    const results: FamilyReceivedAid[] = []
    for (const entry of received) {
      const distribution = await aidDistributionRepository.getById(
        entry.distributionId,
      )
      if (!distribution || distribution.deletedAt) continue
      results.push({ entry, distribution })
    }

    return results.sort((a, b) => {
      const aKey =
        a.entry.receivedAt ||
        a.distribution.distributionDate ||
        a.entry.updatedAt
      const bKey =
        b.entry.receivedAt ||
        b.distribution.distributionDate ||
        b.entry.updatedAt
      return bKey.localeCompare(aKey)
    })
  },

  async addFamilies(
    distributionId: string,
    familyIds: string[],
  ): Promise<AidDistributionFamily[]> {
    return aidDistributionRepository.addFamilies(distributionId, familyIds)
  },

  async removeEntry(entryId: string): Promise<void> {
    await aidDistributionRepository.removeEntry(entryId)
  },

  async setEntryStatus(
    entryId: string,
    status: AidEntryStatus,
    receivedBy?: string | null,
  ): Promise<AidDistributionFamily> {
    return aidDistributionRepository.setEntryStatus(
      entryId,
      status,
      receivedBy,
    )
  },

  async updateEntryNotes(
    entryId: string,
    notes: string | null,
  ): Promise<AidDistributionFamily> {
    return aidDistributionRepository.updateEntry(entryId, { notes })
  },
}

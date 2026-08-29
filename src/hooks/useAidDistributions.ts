import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useState } from 'react'

import type { AidDistributionInput } from '@/repositories/aid-distribution.repository'
import { aidDistributionService } from '@/services/aid-distribution.service'
import type { AidEntryStatus } from '@/types/entities'

export function useAidDistributions() {
  const summariesQuery = useLiveQuery(
    () => aidDistributionService.listSummaries(),
    [],
  )
  const summaries = summariesQuery ?? []
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const run = useCallback(async <T,>(action: () => Promise<T>) => {
    setIsSaving(true)
    setError(null)
    try {
      return await action()
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'common.errors.aidOperation'
      setError(message)
      throw err
    } finally {
      setIsSaving(false)
    }
  }, [])

  return {
    summaries,
    isLoading: summariesQuery === undefined,
    error,
    isSaving,
    create: (input: AidDistributionInput) =>
      run(() => aidDistributionService.create(input)),
    update: (id: string, patch: Partial<AidDistributionInput>) =>
      run(() => aidDistributionService.update(id, patch)),
    softDelete: (id: string) =>
      run(() => aidDistributionService.softDelete(id)),
  }
}

export function useAidDistribution(distributionId: string | undefined) {
  const distributionQuery = useLiveQuery(
    () =>
      distributionId
        ? aidDistributionService.getById(distributionId)
        : Promise.resolve(undefined),
    [distributionId],
  )
  const entriesQuery = useLiveQuery(
    () =>
      distributionId
        ? aidDistributionService.listEntries(distributionId)
        : Promise.resolve([]),
    [distributionId],
  )

  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const run = useCallback(async <T,>(action: () => Promise<T>) => {
    setIsSaving(true)
    setError(null)
    try {
      return await action()
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'common.errors.aidOperation'
      setError(message)
      throw err
    } finally {
      setIsSaving(false)
    }
  }, [])

  return {
    distribution: distributionQuery,
    entries: entriesQuery ?? [],
    isLoading: distributionQuery === undefined || entriesQuery === undefined,
    error,
    isSaving,
    update: (patch: Partial<AidDistributionInput>) => {
      if (!distributionId) throw new Error('aid.notFound')
      return run(() => aidDistributionService.update(distributionId, patch))
    },
    softDelete: () => {
      if (!distributionId) throw new Error('aid.notFound')
      return run(() => aidDistributionService.softDelete(distributionId))
    },
    addFamilies: (familyIds: string[]) => {
      if (!distributionId) throw new Error('aid.notFound')
      return run(() =>
        aidDistributionService.addFamilies(distributionId, familyIds),
      )
    },
    removeEntry: (entryId: string) =>
      run(() => aidDistributionService.removeEntry(entryId)),
    setEntryStatus: (entryId: string, status: AidEntryStatus, receivedBy?: string | null) =>
      run(() =>
        aidDistributionService.setEntryStatus(entryId, status, receivedBy),
      ),
    updateEntryNotes: (entryId: string, notes: string | null) =>
      run(() => aidDistributionService.updateEntryNotes(entryId, notes)),
  }
}

export function useFamilyReceivedAids(familyId: string | undefined) {
  const query = useLiveQuery(
    () =>
      familyId
        ? aidDistributionService.listReceivedForFamily(familyId)
        : Promise.resolve([]),
    [familyId],
  )

  return {
    items: query ?? [],
    isLoading: query === undefined,
  }
}

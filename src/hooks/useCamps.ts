import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useState } from 'react'

import { campService } from '@/services/camp.service'
import type { CampInput } from '@/repositories/camp.repository'
import type { Camp } from '@/types/entities'

export function useCamps() {
  const campsQuery = useLiveQuery(() => campService.list(), [])
  const camps = campsQuery ?? []
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const createCamp = useCallback(async (input: CampInput) => {
    setIsSaving(true)
    setError(null)
    try {
      return await campService.create(input)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'common.errors.createCamp'
      setError(message)
      throw err
    } finally {
      setIsSaving(false)
    }
  }, [])

  const updateCamp = useCallback(async (id: string, patch: Partial<CampInput>) => {
    setIsSaving(true)
    setError(null)
    try {
      return await campService.update(id, patch)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'common.errors.updateCamp'
      setError(message)
      throw err
    } finally {
      setIsSaving(false)
    }
  }, [])

  const deleteCamp = useCallback(async (id: string) => {
    setIsSaving(true)
    setError(null)
    try {
      await campService.softDelete(id)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'common.errors.deleteCamp'
      setError(message)
      throw err
    } finally {
      setIsSaving(false)
    }
  }, [])

  return {
    camps,
    isLoading: campsQuery === undefined,
    error,
    isSaving,
    createCamp,
    updateCamp,
    deleteCamp,
  }
}

export function useCamp(campId: string | undefined) {
  const campQuery = useLiveQuery(async (): Promise<Camp | null> => {
    if (!campId) return null
    const found = await campService.getById(campId)
    return found ?? null
  }, [campId])

  return {
    camp: campQuery ?? undefined,
    isLoading: campId != null && campQuery === undefined,
    notFound: campId != null && campQuery === null,
  }
}

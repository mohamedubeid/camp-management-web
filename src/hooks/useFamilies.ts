import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useState } from 'react'

import type { HouseholdSaveInput } from '@/features/families/lib/household-mappers'
import type { FamilyInput } from '@/repositories/family.repository'
import { familyService } from '@/services/family.service'
import type { Family } from '@/types/entities'

export function useFamilies(sectionId?: string) {
  const familiesQuery = useLiveQuery(
    () =>
      sectionId
        ? familyService.listBySection(sectionId)
        : familyService.list(),
    [sectionId],
  )
  const families = familiesQuery ?? []
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const createFamily = useCallback(async (input: FamilyInput) => {
    setIsSaving(true)
    setError(null)
    try {
      return await familyService.create(input)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to create family'
      setError(message)
      throw err
    } finally {
      setIsSaving(false)
    }
  }, [])

  const updateFamily = useCallback(
    async (id: string, patch: Partial<FamilyInput>) => {
      setIsSaving(true)
      setError(null)
      try {
        return await familyService.update(id, patch)
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to update family'
        setError(message)
        throw err
      } finally {
        setIsSaving(false)
      }
    },
    [],
  )

  const deleteFamily = useCallback(async (id: string) => {
    setIsSaving(true)
    setError(null)
    try {
      await familyService.softDelete(id)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to archive family'
      setError(message)
      throw err
    } finally {
      setIsSaving(false)
    }
  }, [])

  const restoreFamily = useCallback(async (id: string) => {
    setIsSaving(true)
    setError(null)
    try {
      return await familyService.restore(id)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to restore family'
      setError(message)
      throw err
    } finally {
      setIsSaving(false)
    }
  }, [])

  const hardDeleteFamily = useCallback(async (id: string) => {
    setIsSaving(true)
    setError(null)
    try {
      await familyService.hardDelete(id)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to permanently delete family'
      setError(message)
      throw err
    } finally {
      setIsSaving(false)
    }
  }, [])

  const setHeadPerson = useCallback(
    async (familyId: string, headPersonId: string | null) => {
      setIsSaving(true)
      setError(null)
      try {
        await familyService.setHeadPerson(familyId, headPersonId)
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to set head of household'
        setError(message)
        throw err
      } finally {
        setIsSaving(false)
      }
    },
    [],
  )

  const saveHousehold = useCallback(async (input: HouseholdSaveInput) => {
    setIsSaving(true)
    setError(null)
    try {
      return await familyService.saveHousehold(input)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to save household'
      setError(message)
      throw err
    } finally {
      setIsSaving(false)
    }
  }, [])

  return {
    families,
    isLoading: familiesQuery === undefined,
    error,
    isSaving,
    createFamily,
    updateFamily,
    deleteFamily,
    restoreFamily,
    hardDeleteFamily,
    setHeadPerson,
    saveHousehold,
  }
}

export function useArchivedFamilies() {
  const familiesQuery = useLiveQuery(() => familyService.listArchived(), [])
  const families = familiesQuery ?? []
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const restoreFamily = useCallback(async (id: string) => {
    setIsSaving(true)
    setError(null)
    try {
      return await familyService.restore(id)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to restore family'
      setError(message)
      throw err
    } finally {
      setIsSaving(false)
    }
  }, [])

  const hardDeleteFamily = useCallback(async (id: string) => {
    setIsSaving(true)
    setError(null)
    try {
      await familyService.hardDelete(id)
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to permanently delete family'
      setError(message)
      throw err
    } finally {
      setIsSaving(false)
    }
  }, [])

  return {
    families,
    isLoading: familiesQuery === undefined,
    error,
    isSaving,
    restoreFamily,
    hardDeleteFamily,
  }
}

export function useFamily(familyId: string | undefined) {
  const familyQuery = useLiveQuery(async (): Promise<Family | null> => {
    if (!familyId) return null
    const found = await familyService.getById(familyId)
    return found ?? null
  }, [familyId])

  return {
    family: familyQuery ?? undefined,
    isLoading: familyId != null && familyQuery === undefined,
    notFound: familyId != null && familyQuery === null,
  }
}

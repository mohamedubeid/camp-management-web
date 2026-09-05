import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useState } from 'react'

import {
  cityService,
  disabilityTypeService,
  diseaseService,
  governorateService,
  needService,
  specialConditionService,
} from '@/services/lookup.service'

export function useGovernorates() {
  const query = useLiveQuery(() => governorateService.list(), [])
  return {
    governorates: query ?? [],
    isLoading: query === undefined,
  }
}

export function useCities(governorateId?: string) {
  const query = useLiveQuery(
    () =>
      governorateId
        ? cityService.listByGovernorate(governorateId)
        : cityService.list(),
    [governorateId],
  )

  return {
    cities: query ?? [],
    isLoading: query === undefined,
  }
}

export function useDiseases() {
  const query = useLiveQuery(() => diseaseService.list(), [])
  return {
    diseases: query ?? [],
    isLoading: query === undefined,
  }
}

export function useDisabilityTypes() {
  const query = useLiveQuery(() => disabilityTypeService.list(), [])
  return {
    disabilityTypes: query ?? [],
    isLoading: query === undefined,
  }
}

export function useSpecialConditions() {
  const query = useLiveQuery(() => specialConditionService.list(), [])
  return {
    specialConditions: query ?? [],
    isLoading: query === undefined,
  }
}

export function useNeeds(disabilityTypeId?: string) {
  const query = useLiveQuery(
    () =>
      disabilityTypeId
        ? needService.listByDisabilityType(disabilityTypeId)
        : needService.list(),
    [disabilityTypeId],
  )

  return {
    needs: query ?? [],
    isLoading: query === undefined,
  }
}

export function useLookupMutations() {
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const run = useCallback(async <T,>(action: () => Promise<T>) => {
    setIsSaving(true)
    setError(null)
    try {
      return await action()
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'common.errors.lookupOperation'
      setError(message)
      throw err
    } finally {
      setIsSaving(false)
    }
  }, [])

  return {
    isSaving,
    error,
    createGovernorate: (name: string) =>
      run(() => governorateService.create({ name })),
    updateGovernorate: (id: string, name: string) =>
      run(() => governorateService.update(id, { name })),
    deleteGovernorate: (id: string) =>
      run(() => governorateService.softDelete(id)),
    createCity: (governorateId: string, name: string) =>
      run(() => cityService.create({ governorateId, name })),
    updateCity: (id: string, name: string) =>
      run(() => cityService.update(id, { name })),
    deleteCity: (id: string) => run(() => cityService.softDelete(id)),
    createDisease: (name: string) => run(() => diseaseService.create({ name })),
    updateDisease: (id: string, name: string) =>
      run(() => diseaseService.update(id, { name })),
    deleteDisease: (id: string) => run(() => diseaseService.softDelete(id)),
    createDisabilityType: (name: string) =>
      run(() => disabilityTypeService.create({ name })),
    updateDisabilityType: (id: string, name: string) =>
      run(() => disabilityTypeService.update(id, { name })),
    deleteDisabilityType: (id: string) =>
      run(() => disabilityTypeService.softDelete(id)),
    createNeed: (disabilityTypeId: string, name: string) =>
      run(() => needService.create({ disabilityTypeId, name })),
    updateNeed: (id: string, name: string) =>
      run(() => needService.update(id, { name })),
    deleteNeed: (id: string) => run(() => needService.softDelete(id)),
    createSpecialCondition: (name: string) =>
      run(() => specialConditionService.create({ name })),
    updateSpecialCondition: (id: string, name: string) =>
      run(() => specialConditionService.update(id, { name })),
    deleteSpecialCondition: (id: string) =>
      run(() => specialConditionService.softDelete(id)),
  }
}

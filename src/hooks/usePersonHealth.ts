import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useState } from 'react'

import { personHealthService } from '@/services/person-health.service'

export function usePersonHealth(personId: string | undefined) {
  const linksQuery = useLiveQuery(
    () =>
      personId
        ? personHealthService.getLinks(personId)
        : Promise.resolve({
            diseases: [],
            disabilities: [],
            specialConditions: [],
            needs: [],
          }),
    [personId],
  )

  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const run = useCallback(async (action: () => Promise<unknown>) => {
    setIsSaving(true)
    setError(null)
    try {
      await action()
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'common.errors.updateHealthLinks'
      setError(message)
      throw err
    } finally {
      setIsSaving(false)
    }
  }, [])

  return {
    diseases: linksQuery?.diseases ?? [],
    disabilities: linksQuery?.disabilities ?? [],
    specialConditions: linksQuery?.specialConditions ?? [],
    needs: linksQuery?.needs ?? [],
    isLoading: personId != null && linksQuery === undefined,
    error,
    isSaving,
    addDisease: (diseaseId: string) =>
      run(() => {
        if (!personId) return Promise.resolve()
        return personHealthService.addDisease(personId, diseaseId)
      }),
    removeDisease: (diseaseId: string) =>
      run(() => {
        if (!personId) return Promise.resolve()
        return personHealthService.removeDisease(personId, diseaseId)
      }),
    addDisability: (disabilityTypeId: string) =>
      run(() => {
        if (!personId) return Promise.resolve()
        return personHealthService.addDisability(personId, disabilityTypeId)
      }),
    removeDisability: (disabilityTypeId: string) =>
      run(() => {
        if (!personId) return Promise.resolve()
        return personHealthService.removeDisability(personId, disabilityTypeId)
      }),
    addSpecialCondition: (specialConditionId: string, notes?: string | null) =>
      run(() => {
        if (!personId) return Promise.resolve()
        return personHealthService.addSpecialCondition(
          personId,
          specialConditionId,
          notes,
        )
      }),
    removeSpecialCondition: (specialConditionId: string) =>
      run(() => {
        if (!personId) return Promise.resolve()
        return personHealthService.removeSpecialCondition(
          personId,
          specialConditionId,
        )
      }),
    addNeed: (needId: string) =>
      run(() => {
        if (!personId) return Promise.resolve()
        return personHealthService.addNeed(personId, needId)
      }),
    removeNeed: (needId: string) =>
      run(() => {
        if (!personId) return Promise.resolve()
        return personHealthService.removeNeed(personId, needId)
      }),
  }
}

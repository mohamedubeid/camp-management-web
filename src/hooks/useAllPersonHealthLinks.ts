import { useLiveQuery } from 'dexie-react-hooks'

import { personHealthService } from '@/services/person-health.service'

/**
 * Live maps of health link ids per person (for list pages).
 */
export function useAllPersonHealthLinks() {
  const query = useLiveQuery(async () => {
    const [diseases, disabilities, specialConditions, needs] = await Promise.all([
      personHealthService.listAllDiseases(),
      personHealthService.listAllDisabilities(),
      personHealthService.listAllSpecialConditions(),
      personHealthService.listAllNeeds(),
    ])

    const diseaseIdsByPerson = new Map<string, string[]>()
    for (const row of diseases) {
      const list = diseaseIdsByPerson.get(row.personId) ?? []
      list.push(row.diseaseId)
      diseaseIdsByPerson.set(row.personId, list)
    }

    const disabilityIdsByPerson = new Map<string, string[]>()
    for (const row of disabilities) {
      const list = disabilityIdsByPerson.get(row.personId) ?? []
      list.push(row.disabilityTypeId)
      disabilityIdsByPerson.set(row.personId, list)
    }

    const conditionIdsByPerson = new Map<string, string[]>()
    for (const row of specialConditions) {
      const list = conditionIdsByPerson.get(row.personId) ?? []
      list.push(row.specialConditionId)
      conditionIdsByPerson.set(row.personId, list)
    }

    const needIdsByPerson = new Map<string, string[]>()
    for (const row of needs) {
      const list = needIdsByPerson.get(row.personId) ?? []
      list.push(row.needId)
      needIdsByPerson.set(row.personId, list)
    }

    return {
      diseaseIdsByPerson,
      disabilityIdsByPerson,
      conditionIdsByPerson,
      needIdsByPerson,
    }
  }, [])

  return {
    diseaseIdsByPerson: query?.diseaseIdsByPerson ?? new Map<string, string[]>(),
    disabilityIdsByPerson:
      query?.disabilityIdsByPerson ?? new Map<string, string[]>(),
    conditionIdsByPerson:
      query?.conditionIdsByPerson ?? new Map<string, string[]>(),
    needIdsByPerson: query?.needIdsByPerson ?? new Map<string, string[]>(),
    isLoading: query === undefined,
  }
}

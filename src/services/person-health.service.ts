import { personHealthRepository } from '@/repositories/person-health.repository'
import type {
  PersonDisability,
  PersonDisease,
  PersonNeed,
  PersonSpecialCondition,
} from '@/types/entities'

export type HealthLinksReplaceInput = {
  diseaseIds: string[]
  disabilityIds: string[]
  specialConditions: { specialConditionId: string; notes: string | null }[]
  needIds: string[]
}

export const personHealthService = {
  listAllDiseases: () => personHealthRepository.listAllDiseases(),
  listAllDisabilities: () => personHealthRepository.listAllDisabilities(),
  listAllSpecialConditions: () =>
    personHealthRepository.listAllSpecialConditions(),
  listAllNeeds: () => personHealthRepository.listAllNeeds(),

  listDiseases: (personId: string) =>
    personHealthRepository.listDiseases(personId),
  addDisease: (personId: string, diseaseId: string) =>
    personHealthRepository.addDisease({ personId, diseaseId }),
  removeDisease: (personId: string, diseaseId: string) =>
    personHealthRepository.removeDisease(personId, diseaseId),

  listDisabilities: (personId: string) =>
    personHealthRepository.listDisabilities(personId),
  addDisability: (personId: string, disabilityTypeId: string) =>
    personHealthRepository.addDisability({ personId, disabilityTypeId }),
  removeDisability: (personId: string, disabilityTypeId: string) =>
    personHealthRepository.removeDisability(personId, disabilityTypeId),

  listSpecialConditions: (personId: string) =>
    personHealthRepository.listSpecialConditions(personId),
  addSpecialCondition: (
    personId: string,
    specialConditionId: string,
    notes?: string | null,
  ) =>
    personHealthRepository.addSpecialCondition({
      personId,
      specialConditionId,
      notes: notes ?? null,
    }),
  removeSpecialCondition: (personId: string, specialConditionId: string) =>
    personHealthRepository.removeSpecialCondition(
      personId,
      specialConditionId,
    ),

  listNeeds: (personId: string) => personHealthRepository.listNeeds(personId),
  addNeed: (personId: string, needId: string) =>
    personHealthRepository.addNeed({ personId, needId }),
  removeNeed: (personId: string, needId: string) =>
    personHealthRepository.removeNeed(personId, needId),

  async getLinks(personId: string): Promise<{
    diseases: PersonDisease[]
    disabilities: PersonDisability[]
    specialConditions: PersonSpecialCondition[]
    needs: PersonNeed[]
  }> {
    const [diseases, disabilities, specialConditions, needs] = await Promise.all([
      personHealthRepository.listDiseases(personId),
      personHealthRepository.listDisabilities(personId),
      personHealthRepository.listSpecialConditions(personId),
      personHealthRepository.listNeeds(personId),
    ])
    return { diseases, disabilities, specialConditions, needs }
  },

  async replaceLinks(
    personId: string,
    input: HealthLinksReplaceInput,
  ): Promise<void> {
    const current = await personHealthService.getLinks(personId)

    const nextDiseases = new Set(input.diseaseIds)
    for (const row of current.diseases) {
      if (!nextDiseases.has(row.diseaseId)) {
        await personHealthRepository.removeDisease(personId, row.diseaseId)
      }
    }
    const existingDiseases = new Set(current.diseases.map((row) => row.diseaseId))
    for (const diseaseId of input.diseaseIds) {
      if (!existingDiseases.has(diseaseId)) {
        await personHealthRepository.addDisease({ personId, diseaseId })
      }
    }

    const nextDisabilities = new Set(input.disabilityIds)
    for (const row of current.disabilities) {
      if (!nextDisabilities.has(row.disabilityTypeId)) {
        await personHealthRepository.removeDisability(
          personId,
          row.disabilityTypeId,
        )
      }
    }
    const existingDisabilities = new Set(
      current.disabilities.map((row) => row.disabilityTypeId),
    )
    for (const disabilityTypeId of input.disabilityIds) {
      if (!existingDisabilities.has(disabilityTypeId)) {
        await personHealthRepository.addDisability({
          personId,
          disabilityTypeId,
        })
      }
    }

    const nextConditions = new Map(
      input.specialConditions.map((row) => [
        row.specialConditionId,
        row.notes ?? null,
      ]),
    )
    for (const row of current.specialConditions) {
      if (!nextConditions.has(row.specialConditionId)) {
        await personHealthRepository.removeSpecialCondition(
          personId,
          row.specialConditionId,
        )
      }
    }
    const existingConditions = new Map(
      current.specialConditions.map((row) => [
        row.specialConditionId,
        row.notes ?? null,
      ]),
    )
    for (const [specialConditionId, notes] of nextConditions) {
      const existingNotes = existingConditions.get(specialConditionId)
      if (existingNotes === undefined) {
        await personHealthRepository.addSpecialCondition({
          personId,
          specialConditionId,
          notes,
        })
      } else if (existingNotes !== notes) {
        await personHealthRepository.removeSpecialCondition(
          personId,
          specialConditionId,
        )
        await personHealthRepository.addSpecialCondition({
          personId,
          specialConditionId,
          notes,
        })
      }
    }

    const nextNeeds = new Set(input.needIds)
    for (const row of current.needs) {
      if (!nextNeeds.has(row.needId)) {
        await personHealthRepository.removeNeed(personId, row.needId)
      }
    }
    const existingNeeds = new Set(current.needs.map((row) => row.needId))
    for (const needId of input.needIds) {
      if (!existingNeeds.has(needId)) {
        await personHealthRepository.addNeed({ personId, needId })
      }
    }
  },
}

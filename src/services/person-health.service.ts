import { personHealthRepository } from '@/repositories/person-health.repository'
import type {
  PersonDisability,
  PersonDisease,
  PersonSpecialCondition,
} from '@/types/entities'

export const personHealthService = {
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

  async getLinks(personId: string): Promise<{
    diseases: PersonDisease[]
    disabilities: PersonDisability[]
    specialConditions: PersonSpecialCondition[]
  }> {
    const [diseases, disabilities, specialConditions] = await Promise.all([
      personHealthRepository.listDiseases(personId),
      personHealthRepository.listDisabilities(personId),
      personHealthRepository.listSpecialConditions(personId),
    ])
    return { diseases, disabilities, specialConditions }
  },
}

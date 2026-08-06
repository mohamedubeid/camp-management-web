import {
  cityRepository,
  type CityInput,
} from '@/repositories/city.repository'
import {
  governorateRepository,
  type GovernorateInput,
} from '@/repositories/governorate.repository'
import {
  diseaseRepository,
  disabilityTypeRepository,
  specialConditionRepository,
  type DiseaseInput,
  type DisabilityTypeInput,
  type SpecialConditionInput,
} from '@/repositories/lookup.repository'
import { personHealthRepository } from '@/repositories/person-health.repository'
import { db } from '@/lib/db'

export const governorateService = {
  list: () => governorateRepository.listActive(),
  getById: (id: string) => governorateRepository.getById(id),
  create: (input: GovernorateInput) => governorateRepository.create(input),
  update: (id: string, patch: Partial<GovernorateInput>) =>
    governorateRepository.update(id, patch),
  async softDelete(id: string): Promise<void> {
    const cities = await cityRepository.listByGovernorate(id)
    if (cities.length > 0) {
      throw new Error(
        'Cannot delete a governorate that still has cities. Delete cities first.',
      )
    }
    const linked = await db.families
      .filter(
        (f) => f.deletedAt === null && f.originalGovernorateId === id,
      )
      .count()
    if (linked > 0) {
      throw new Error(
        'Cannot delete a governorate still referenced by families.',
      )
    }
    await governorateRepository.softDelete(id)
  },
}

export const cityService = {
  list: () => cityRepository.listActive(),
  listByGovernorate: (governorateId: string) =>
    cityRepository.listByGovernorate(governorateId),
  getById: (id: string) => cityRepository.getById(id),
  create: (input: CityInput) => cityRepository.create(input),
  update: (id: string, patch: Partial<CityInput>) =>
    cityRepository.update(id, patch),
  async softDelete(id: string): Promise<void> {
    const linked = await db.families
      .filter((f) => f.deletedAt === null && f.originalCityId === id)
      .count()
    if (linked > 0) {
      throw new Error('Cannot delete a city still referenced by families.')
    }
    await cityRepository.softDelete(id)
  },
}

export const diseaseService = {
  list: () => diseaseRepository.listActive(),
  getById: (id: string) => diseaseRepository.getById(id),
  create: (input: DiseaseInput) => diseaseRepository.create(input),
  update: (id: string, patch: Partial<DiseaseInput>) =>
    diseaseRepository.update(id, patch),
  async softDelete(id: string): Promise<void> {
    const links = await personHealthRepository.listAllDiseases()
    if (links.some((row) => row.diseaseId === id)) {
      throw new Error('Cannot delete a disease still linked to people.')
    }
    await diseaseRepository.softDelete(id)
  },
}

export const disabilityTypeService = {
  list: () => disabilityTypeRepository.listActive(),
  getById: (id: string) => disabilityTypeRepository.getById(id),
  create: (input: DisabilityTypeInput) =>
    disabilityTypeRepository.create(input),
  update: (id: string, patch: Partial<DisabilityTypeInput>) =>
    disabilityTypeRepository.update(id, patch),
  async softDelete(id: string): Promise<void> {
    const links = await personHealthRepository.listAllDisabilities()
    if (links.some((row) => row.disabilityTypeId === id)) {
      throw new Error(
        'Cannot delete a disability type still linked to people.',
      )
    }
    await disabilityTypeRepository.softDelete(id)
  },
}

export const specialConditionService = {
  list: () => specialConditionRepository.listActive(),
  getById: (id: string) => specialConditionRepository.getById(id),
  create: (input: SpecialConditionInput) =>
    specialConditionRepository.create(input),
  update: (id: string, patch: Partial<SpecialConditionInput>) =>
    specialConditionRepository.update(id, patch),
  async softDelete(id: string): Promise<void> {
    const links = await personHealthRepository.listAllSpecialConditions()
    if (links.some((row) => row.specialConditionId === id)) {
      throw new Error(
        'Cannot delete a special condition still linked to people.',
      )
    }
    await specialConditionRepository.softDelete(id)
  },
}

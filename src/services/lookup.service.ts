import {
  governorateRepository,
  type GovernorateInput,
} from '@/repositories/governorate.repository'
import {
  cityRepository,
  type CityInput,
} from '@/repositories/city.repository'
import {
  diseaseRepository,
  disabilityTypeRepository,
  specialConditionRepository,
  type DiseaseInput,
  type DisabilityTypeInput,
  type SpecialConditionInput,
} from '@/repositories/lookup.repository'
import { SEED_LOOKUP_DATA } from '@/constants/seed-lookups'

export const governorateService = {
  list: () => governorateRepository.listActive(),
  getById: (id: string) => governorateRepository.getById(id),
  create: (input: GovernorateInput) => governorateRepository.create(input),
  update: (id: string, patch: Partial<GovernorateInput>) =>
    governorateRepository.update(id, patch),
  softDelete: (id: string) => governorateRepository.softDelete(id),
}

export const cityService = {
  list: () => cityRepository.listActive(),
  listByGovernorate: (governorateId: string) =>
    cityRepository.listByGovernorate(governorateId),
  getById: (id: string) => cityRepository.getById(id),
  create: (input: CityInput) => cityRepository.create(input),
  update: (id: string, patch: Partial<CityInput>) =>
    cityRepository.update(id, patch),
  softDelete: (id: string) => cityRepository.softDelete(id),
}

export const diseaseService = {
  list: () => diseaseRepository.listActive(),
  getById: (id: string) => diseaseRepository.getById(id),
  create: (input: DiseaseInput) => diseaseRepository.create(input),
  update: (id: string, patch: Partial<DiseaseInput>) =>
    diseaseRepository.update(id, patch),
  softDelete: (id: string) => diseaseRepository.softDelete(id),
}

export const disabilityTypeService = {
  list: () => disabilityTypeRepository.listActive(),
  getById: (id: string) => disabilityTypeRepository.getById(id),
  create: (input: DisabilityTypeInput) =>
    disabilityTypeRepository.create(input),
  update: (id: string, patch: Partial<DisabilityTypeInput>) =>
    disabilityTypeRepository.update(id, patch),
  softDelete: (id: string) => disabilityTypeRepository.softDelete(id),
}

export const specialConditionService = {
  list: () => specialConditionRepository.listActive(),
  getById: (id: string) => specialConditionRepository.getById(id),
  create: (input: SpecialConditionInput) =>
    specialConditionRepository.create(input),
  update: (id: string, patch: Partial<SpecialConditionInput>) =>
    specialConditionRepository.update(id, patch),
  softDelete: (id: string) => specialConditionRepository.softDelete(id),
}

export interface SeedLookupsResult {
  governoratesAdded: number
  citiesAdded: number
  diseasesAdded: number
  disabilityTypesAdded: number
  specialConditionsAdded: number
}

/**
 * Seeds empty lookup tables only (idempotent per table).
 * Safe to run offline for demos before the Laravel lookup sync exists.
 */
export async function seedLocalLookups(): Promise<SeedLookupsResult> {
  const result: SeedLookupsResult = {
    governoratesAdded: 0,
    citiesAdded: 0,
    diseasesAdded: 0,
    disabilityTypesAdded: 0,
    specialConditionsAdded: 0,
  }

  const existingGovernorates = await governorateRepository.listActive()
  if (existingGovernorates.length === 0) {
    for (const item of SEED_LOOKUP_DATA.governorates) {
      const governorate = await governorateRepository.create({
        name: item.name,
      })
      result.governoratesAdded += 1
      for (const cityName of item.cities) {
        await cityRepository.create({
          governorateId: governorate.id,
          name: cityName,
        })
        result.citiesAdded += 1
      }
    }
  }

  const existingDiseases = await diseaseRepository.listActive()
  if (existingDiseases.length === 0) {
    for (const name of SEED_LOOKUP_DATA.diseases) {
      await diseaseRepository.create({ name })
      result.diseasesAdded += 1
    }
  }

  const existingDisabilities = await disabilityTypeRepository.listActive()
  if (existingDisabilities.length === 0) {
    for (const name of SEED_LOOKUP_DATA.disabilityTypes) {
      await disabilityTypeRepository.create({ name })
      result.disabilityTypesAdded += 1
    }
  }

  const existingConditions = await specialConditionRepository.listActive()
  if (existingConditions.length === 0) {
    for (const name of SEED_LOOKUP_DATA.specialConditions) {
      await specialConditionRepository.create({ name })
      result.specialConditionsAdded += 1
    }
  }

  return result
}

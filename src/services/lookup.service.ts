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

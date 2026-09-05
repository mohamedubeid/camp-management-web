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
import {
  needRepository,
  type NeedInput,
} from '@/repositories/need.repository'
import { personHealthRepository } from '@/repositories/person-health.repository'
import { db } from '@/lib/db'

function normalizeLookupName(name: string): string {
  return name.trim().replace(/\s+/g, ' ')
}

function namesEqual(a: string, b: string): boolean {
  return normalizeLookupName(a) === normalizeLookupName(b)
}

export const governorateService = {
  list: () => governorateRepository.listActive(),
  getById: (id: string) => governorateRepository.getById(id),

  async create(input: GovernorateInput) {
    const name = normalizeLookupName(input.name)
    if (!name) {
      throw new Error('settings.locations.nameRequired')
    }
    const existing = await governorateRepository.listActive()
    if (existing.some((row) => namesEqual(row.name, name))) {
      throw new Error('settings.locations.duplicateGovernorate')
    }
    return governorateRepository.create({ ...input, name })
  },

  async update(id: string, patch: Partial<GovernorateInput>) {
    if (patch.name !== undefined) {
      const name = normalizeLookupName(patch.name)
      if (!name) {
        throw new Error('settings.locations.nameRequired')
      }
      const existing = await governorateRepository.listActive()
      if (existing.some((row) => row.id !== id && namesEqual(row.name, name))) {
        throw new Error('settings.locations.duplicateGovernorate')
      }
      return governorateRepository.update(id, { ...patch, name })
    }
    return governorateRepository.update(id, patch)
  },

  async softDelete(id: string): Promise<void> {
    const cities = await cityRepository.listByGovernorate(id)
    if (cities.length > 0) {
      throw new Error('settings.locations.deleteGovernorateHasCities')
    }
    const linked = await db.families
      .filter(
        (f) => f.deletedAt === null && f.originalGovernorateId === id,
      )
      .count()
    if (linked > 0) {
      throw new Error('settings.locations.deleteGovernorateInUse')
    }
    await governorateRepository.softDelete(id)
  },
}

export const cityService = {
  list: () => cityRepository.listActive(),
  listByGovernorate: (governorateId: string) =>
    cityRepository.listByGovernorate(governorateId),
  getById: (id: string) => cityRepository.getById(id),

  async create(input: CityInput) {
    const name = normalizeLookupName(input.name)
    if (!name) {
      throw new Error('settings.locations.nameRequired')
    }
    const existing = await cityRepository.listByGovernorate(input.governorateId)
    if (existing.some((row) => namesEqual(row.name, name))) {
      throw new Error('settings.locations.duplicateCity')
    }
    return cityRepository.create({ ...input, name })
  },

  async update(id: string, patch: Partial<CityInput>) {
    if (patch.name !== undefined || patch.governorateId !== undefined) {
      const current = await cityRepository.getById(id)
      if (!current || current.deletedAt) {
        throw new Error('City not found')
      }
      const name = normalizeLookupName(patch.name ?? current.name)
      if (!name) {
        throw new Error('settings.locations.nameRequired')
      }
      const governorateId = patch.governorateId ?? current.governorateId
      const existing = await cityRepository.listByGovernorate(governorateId)
      if (existing.some((row) => row.id !== id && namesEqual(row.name, name))) {
        throw new Error('settings.locations.duplicateCity')
      }
      return cityRepository.update(id, { ...patch, name, governorateId })
    }
    return cityRepository.update(id, patch)
  },

  async softDelete(id: string): Promise<void> {
    const linked = await db.families
      .filter((f) => f.deletedAt === null && f.originalCityId === id)
      .count()
    if (linked > 0) {
      throw new Error('settings.locations.deleteCityInUse')
    }
    await cityRepository.softDelete(id)
  },
}

export const diseaseService = {
  list: () => diseaseRepository.listActive(),
  getById: (id: string) => diseaseRepository.getById(id),

  async create(input: DiseaseInput) {
    const name = normalizeLookupName(input.name)
    if (!name) {
      throw new Error('settings.lookups.nameRequired')
    }
    const existing = await diseaseRepository.listActive()
    if (existing.some((row) => namesEqual(row.name, name))) {
      throw new Error('settings.lookups.duplicateName')
    }
    return diseaseRepository.create({ ...input, name })
  },

  async update(id: string, patch: Partial<DiseaseInput>) {
    if (patch.name !== undefined) {
      const name = normalizeLookupName(patch.name)
      if (!name) {
        throw new Error('settings.lookups.nameRequired')
      }
      const existing = await diseaseRepository.listActive()
      if (existing.some((row) => row.id !== id && namesEqual(row.name, name))) {
        throw new Error('settings.lookups.duplicateName')
      }
      return diseaseRepository.update(id, { ...patch, name })
    }
    return diseaseRepository.update(id, patch)
  },

  async softDelete(id: string): Promise<void> {
    const links = await personHealthRepository.listAllDiseases()
    if (links.some((row) => row.diseaseId === id)) {
      throw new Error('settings.lookups.deleteDiseaseInUse')
    }
    await diseaseRepository.softDelete(id)
  },
}

export const disabilityTypeService = {
  list: () => disabilityTypeRepository.listActive(),
  getById: (id: string) => disabilityTypeRepository.getById(id),

  async create(input: DisabilityTypeInput) {
    const name = normalizeLookupName(input.name)
    if (!name) {
      throw new Error('settings.lookups.nameRequired')
    }
    const existing = await disabilityTypeRepository.listActive()
    if (existing.some((row) => namesEqual(row.name, name))) {
      throw new Error('settings.lookups.duplicateName')
    }
    return disabilityTypeRepository.create({ ...input, name })
  },

  async update(id: string, patch: Partial<DisabilityTypeInput>) {
    if (patch.name !== undefined) {
      const name = normalizeLookupName(patch.name)
      if (!name) {
        throw new Error('settings.lookups.nameRequired')
      }
      const existing = await disabilityTypeRepository.listActive()
      if (existing.some((row) => row.id !== id && namesEqual(row.name, name))) {
        throw new Error('settings.lookups.duplicateName')
      }
      return disabilityTypeRepository.update(id, { ...patch, name })
    }
    return disabilityTypeRepository.update(id, patch)
  },

  async softDelete(id: string): Promise<void> {
    const links = await personHealthRepository.listAllDisabilities()
    if (links.some((row) => row.disabilityTypeId === id)) {
      throw new Error('settings.lookups.deleteDisabilityInUse')
    }
    const needs = await needRepository.listByDisabilityType(id)
    if (needs.length > 0) {
      throw new Error('settings.lookups.deleteDisabilityHasNeeds')
    }
    await disabilityTypeRepository.softDelete(id)
  },
}

export const needService = {
  list: () => needRepository.listActive(),
  listByDisabilityType: (disabilityTypeId: string) =>
    needRepository.listByDisabilityType(disabilityTypeId),
  getById: (id: string) => needRepository.getById(id),

  async create(input: NeedInput) {
    const name = normalizeLookupName(input.name)
    if (!name) {
      throw new Error('settings.lookups.nameRequired')
    }
    const existing = await needRepository.listByDisabilityType(
      input.disabilityTypeId,
    )
    if (existing.some((row) => namesEqual(row.name, name))) {
      throw new Error('settings.lookups.duplicateName')
    }
    return needRepository.create({ ...input, name })
  },

  async update(id: string, patch: Partial<NeedInput>) {
    if (patch.name !== undefined || patch.disabilityTypeId !== undefined) {
      const current = await needRepository.getById(id)
      if (!current || current.deletedAt) {
        throw new Error('Need not found')
      }
      const name = normalizeLookupName(patch.name ?? current.name)
      if (!name) {
        throw new Error('settings.lookups.nameRequired')
      }
      const disabilityTypeId = patch.disabilityTypeId ?? current.disabilityTypeId
      const existing = await needRepository.listByDisabilityType(disabilityTypeId)
      if (existing.some((row) => row.id !== id && namesEqual(row.name, name))) {
        throw new Error('settings.lookups.duplicateName')
      }
      return needRepository.update(id, { ...patch, name, disabilityTypeId })
    }
    return needRepository.update(id, patch)
  },

  async softDelete(id: string): Promise<void> {
    const links = await personHealthRepository.listAllNeeds()
    if (links.some((row) => row.needId === id)) {
      throw new Error('settings.lookups.deleteNeedInUse')
    }
    await needRepository.softDelete(id)
  },
}

export const specialConditionService = {
  list: () => specialConditionRepository.listActive(),
  getById: (id: string) => specialConditionRepository.getById(id),

  async create(input: SpecialConditionInput) {
    const name = normalizeLookupName(input.name)
    if (!name) {
      throw new Error('settings.lookups.nameRequired')
    }
    const existing = await specialConditionRepository.listActive()
    if (existing.some((row) => namesEqual(row.name, name))) {
      throw new Error('settings.lookups.duplicateName')
    }
    return specialConditionRepository.create({ ...input, name })
  },

  async update(id: string, patch: Partial<SpecialConditionInput>) {
    if (patch.name !== undefined) {
      const name = normalizeLookupName(patch.name)
      if (!name) {
        throw new Error('settings.lookups.nameRequired')
      }
      const existing = await specialConditionRepository.listActive()
      if (existing.some((row) => row.id !== id && namesEqual(row.name, name))) {
        throw new Error('settings.lookups.duplicateName')
      }
      return specialConditionRepository.update(id, { ...patch, name })
    }
    return specialConditionRepository.update(id, patch)
  },

  async softDelete(id: string): Promise<void> {
    const links = await personHealthRepository.listAllSpecialConditions()
    if (links.some((row) => row.specialConditionId === id)) {
      throw new Error('settings.lookups.deleteConditionInUse')
    }
    await specialConditionRepository.softDelete(id)
  },
}

import Dexie, { type EntityTable, type Table } from 'dexie'

import type {
  AidDistribution,
  AidDistributionFamily,
  Camp,
  City,
  DisabilityType,
  Disease,
  Family,
  Governorate,
  Need,
  Person,
  PersonDisability,
  PersonDisease,
  PersonNeed,
  PersonSpecialCondition,
  Section,
  SpecialCondition,
  User,
} from '@/types/entities'
import type { SyncQueueItem } from '@/types/sync'

export class CampManagementDB extends Dexie {
  users!: EntityTable<User, 'id'>
  camps!: EntityTable<Camp, 'id'>
  sections!: EntityTable<Section, 'id'>
  governorates!: EntityTable<Governorate, 'id'>
  cities!: EntityTable<City, 'id'>
  families!: EntityTable<Family, 'id'>
  people!: EntityTable<Person, 'id'>
  diseases!: EntityTable<Disease, 'id'>
  disability_types!: EntityTable<DisabilityType, 'id'>
  special_conditions!: EntityTable<SpecialCondition, 'id'>
  needs!: EntityTable<Need, 'id'>
  person_diseases!: Table<PersonDisease, [string, string]>
  person_disabilities!: Table<PersonDisability, [string, string]>
  person_special_conditions!: Table<PersonSpecialCondition, [string, string]>
  person_needs!: Table<PersonNeed, [string, string]>
  aid_distributions!: EntityTable<AidDistribution, 'id'>
  aid_distribution_families!: EntityTable<AidDistributionFamily, 'id'>
  sync_queue!: EntityTable<SyncQueueItem, 'id'>

  constructor() {
    super('camp_management')

    // v1 — mirrors the Laravel schema (plus offline sync_queue / syncStatus).
    this.version(1).stores({
      users: 'id, email, syncStatus, updatedAt, deletedAt',
      camps: 'id, name, isActive, syncStatus, updatedAt, deletedAt',
      sections: 'id, campId, name, code, syncStatus, updatedAt, deletedAt',
      governorates: 'id, name, syncStatus, updatedAt, deletedAt',
      cities: 'id, governorateId, name, syncStatus, updatedAt, deletedAt',
      families:
        'id, sectionId, headPersonId, phone, originalGovernorateId, originalCityId, syncStatus, updatedAt, deletedAt',
      people:
        'id, familyId, familyRole, nationalId, firstName, lastName, gender, isDeceased, syncStatus, updatedAt, deletedAt',
      diseases: 'id, name, syncStatus, updatedAt, deletedAt',
      disability_types: 'id, name, syncStatus, updatedAt, deletedAt',
      special_conditions: 'id, name, syncStatus, updatedAt, deletedAt',
      person_diseases: '[personId+diseaseId], personId, diseaseId',
      person_disabilities:
        '[personId+disabilityTypeId], personId, disabilityTypeId',
      person_special_conditions:
        '[personId+specialConditionId], personId, specialConditionId',
      sync_queue: 'id, entityType, entityId, status, createdAt',
    })

    // v2 — aid distribution module
    this.version(2).stores({
      users: 'id, email, syncStatus, updatedAt, deletedAt',
      camps: 'id, name, isActive, syncStatus, updatedAt, deletedAt',
      sections: 'id, campId, name, code, syncStatus, updatedAt, deletedAt',
      governorates: 'id, name, syncStatus, updatedAt, deletedAt',
      cities: 'id, governorateId, name, syncStatus, updatedAt, deletedAt',
      families:
        'id, sectionId, headPersonId, phone, originalGovernorateId, originalCityId, syncStatus, updatedAt, deletedAt',
      people:
        'id, familyId, familyRole, nationalId, firstName, lastName, gender, isDeceased, syncStatus, updatedAt, deletedAt',
      diseases: 'id, name, syncStatus, updatedAt, deletedAt',
      disability_types: 'id, name, syncStatus, updatedAt, deletedAt',
      special_conditions: 'id, name, syncStatus, updatedAt, deletedAt',
      person_diseases: '[personId+diseaseId], personId, diseaseId',
      person_disabilities:
        '[personId+disabilityTypeId], personId, disabilityTypeId',
      person_special_conditions:
        '[personId+specialConditionId], personId, specialConditionId',
      aid_distributions:
        'id, name, type, status, distributionDate, syncStatus, updatedAt, deletedAt',
      aid_distribution_families:
        'id, distributionId, familyId, [distributionId+familyId], status, syncStatus, updatedAt, deletedAt',
      sync_queue: 'id, entityType, entityId, status, createdAt',
    })

    // v3 — disability needs lookup + person_needs
    this.version(3).stores({
      users: 'id, email, syncStatus, updatedAt, deletedAt',
      camps: 'id, name, isActive, syncStatus, updatedAt, deletedAt',
      sections: 'id, campId, name, code, syncStatus, updatedAt, deletedAt',
      governorates: 'id, name, syncStatus, updatedAt, deletedAt',
      cities: 'id, governorateId, name, syncStatus, updatedAt, deletedAt',
      families:
        'id, sectionId, headPersonId, phone, originalGovernorateId, originalCityId, syncStatus, updatedAt, deletedAt',
      people:
        'id, familyId, familyRole, nationalId, firstName, lastName, gender, isDeceased, syncStatus, updatedAt, deletedAt',
      diseases: 'id, name, syncStatus, updatedAt, deletedAt',
      disability_types: 'id, name, syncStatus, updatedAt, deletedAt',
      special_conditions: 'id, name, syncStatus, updatedAt, deletedAt',
      needs: 'id, disabilityTypeId, name, syncStatus, updatedAt, deletedAt',
      person_diseases: '[personId+diseaseId], personId, diseaseId',
      person_disabilities:
        '[personId+disabilityTypeId], personId, disabilityTypeId',
      person_special_conditions:
        '[personId+specialConditionId], personId, specialConditionId',
      person_needs: '[personId+needId], personId, needId',
      aid_distributions:
        'id, name, type, status, distributionDate, syncStatus, updatedAt, deletedAt',
      aid_distribution_families:
        'id, distributionId, familyId, [distributionId+familyId], status, syncStatus, updatedAt, deletedAt',
      sync_queue: 'id, entityType, entityId, status, createdAt',
    })
  }
}

export const db = new CampManagementDB()

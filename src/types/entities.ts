export type SyncStatus = 'pending' | 'synced' | 'failed'

/** Offline-first metadata (not columns on the Laravel tables). */
export interface SyncMeta {
  createdAt: string
  updatedAt: string
  deletedAt: string | null
  syncStatus: SyncStatus
}

export type EntityInput<T extends SyncMeta & { id: string }> = Omit<
  T,
  'id' | 'createdAt' | 'updatedAt' | 'deletedAt' | 'syncStatus'
>

export type FamilyRole =
  | 'HUSBAND'
  | 'WIFE'
  | 'CHILD'
  | 'SINGLE_WOMAN'
  | 'SINGLE_FAMILY_PROVIDER'
export type Gender = 'MALE' | 'FEMALE'
export type MaritalStatus =
  | 'SINGLE'
  | 'MARRIED'
  | 'WIDOWED'
  | 'DIVORCED'
  | 'POLYGAMOUS'

/** Password stays on the server — never persisted in IndexedDB. */
export interface User extends SyncMeta {
  id: string
  name: string
  email: string
  lastLoginAt?: string | null
}

export interface Camp extends SyncMeta {
  id: string
  name: string
  description?: string | null
  /** Shelter / center manager */
  managerName?: string | null
  phone?: string | null
  alternatePhone?: string | null
  latitude?: number | null
  longitude?: number | null
  addressDetails?: string | null
  isActive: boolean
}

export interface Section extends SyncMeta {
  id: string
  campId: string
  name: string
  code?: string | null
  notes?: string | null
}

export interface Governorate extends SyncMeta {
  id: string
  name: string
}

export interface City extends SyncMeta {
  id: string
  governorateId: string
  name: string
}

export interface Family extends SyncMeta {
  id: string
  sectionId: string
  headPersonId?: string | null
  phone?: string | null
  alternatePhone?: string | null
  originalGovernorateId?: string | null
  originalCityId?: string | null
  originalAddressDetails?: string | null
  notes?: string | null
}

export interface Person extends SyncMeta {
  id: string
  familyId: string
  familyRole: FamilyRole
  nationalId?: string | null
  firstName: string
  fatherName: string
  grandfatherName?: string | null
  lastName: string
  gender: Gender
  birthDate?: string | null
  maritalStatus?: MaritalStatus | null
  occupation?: string | null
  student: boolean
  isPregnant: boolean
  pregnancyMonth?: number | null
  isBreastfeeding: boolean
  isDeceased: boolean
  dateOfDeath?: string | null
  healthNotes?: string | null
  notes?: string | null
}

export interface Disease extends SyncMeta {
  id: string
  name: string
}

export interface DisabilityType extends SyncMeta {
  id: string
  name: string
}

export interface SpecialCondition extends SyncMeta {
  id: string
  name: string
}

export interface Need extends SyncMeta {
  id: string
  disabilityTypeId: string
  name: string
}

/** Composite PK: (personId, diseaseId) */
export interface PersonDisease {
  personId: string
  diseaseId: string
}

/** Composite PK: (personId, disabilityTypeId) */
export interface PersonDisability {
  personId: string
  disabilityTypeId: string
}

/** Composite PK: (personId, specialConditionId) */
export interface PersonSpecialCondition {
  personId: string
  specialConditionId: string
  notes?: string | null
}

/** Composite PK: (personId, needId) */
export interface PersonNeed {
  personId: string
  needId: string
}

export type AidDistributionType =
  | 'FOOD'
  | 'HEALTH'
  | 'BREAD'
  | 'MEALS'
  | 'CASH'
  | 'OTHER'
  /** @deprecated Kept for older local records only */
  | 'NON_FOOD'
export type AidDistributionStatus = 'DRAFT' | 'OPEN' | 'COMPLETED'
export type AidEntryStatus =
  | 'PENDING'
  | 'RECEIVED'
  | 'NOT_RECEIVED'
  | 'CANCELLED'

export interface AidDistribution extends SyncMeta {
  id: string
  name: string
  type: AidDistributionType
  status: AidDistributionStatus
  distributionDate?: string | null
  notes?: string | null
}

export interface AidDistributionFamily extends SyncMeta {
  id: string
  distributionId: string
  familyId: string
  status: AidEntryStatus
  receivedAt?: string | null
  receivedBy?: string | null
  notes?: string | null
}

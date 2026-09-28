import type { FamilyRole, Gender, MaritalStatus } from '@/types/entities'

export type YesNoAny = '' | 'yes' | 'no'

/** Orphan status relative to living parents in the household (under 18). */
export type OrphanStatusFilter =
  | ''
  | 'no_father'
  | 'no_mother'
  | 'no_parents'

export type PersonFiltersState = {
  name: string
  nationalId: string
  campId: string
  sectionId: string
  familyRole: '' | FamilyRole
  isHead: YesNoAny
  gender: '' | Gender
  maritalStatus: '' | MaritalStatus
  orphanStatus: OrphanStatusFilter
  minAge: string
  maxAge: string
  minAgeMonths: string
  maxAgeMonths: string
  occupation: string
  student: YesNoAny
  isPregnant: YesNoAny
  isBreastfeeding: YesNoAny
  isDeceased: YesNoAny
  hasDiseases: YesNoAny
  hasDisabilities: YesNoAny
  hasSpecialConditions: YesNoAny
  diseaseIds: string[]
  disabilityTypeIds: string[]
  specialConditionId: string
}

export const EMPTY_PERSON_FILTERS: PersonFiltersState = {
  name: '',
  nationalId: '',
  campId: '',
  sectionId: '',
  familyRole: '',
  isHead: '',
  gender: '',
  maritalStatus: '',
  orphanStatus: '',
  minAge: '',
  maxAge: '',
  minAgeMonths: '',
  maxAgeMonths: '',
  occupation: '',
  student: '',
  isPregnant: '',
  isBreastfeeding: '',
  isDeceased: '',
  hasDiseases: '',
  hasDisabilities: '',
  hasSpecialConditions: '',
  diseaseIds: [],
  disabilityTypeIds: [],
  specialConditionId: '',
}

export function personFiltersActive(state: PersonFiltersState): boolean {
  return (Object.keys(EMPTY_PERSON_FILTERS) as (keyof PersonFiltersState)[]).some(
    (key) => {
      const current = state[key]
      const empty = EMPTY_PERSON_FILTERS[key]
      if (Array.isArray(current) && Array.isArray(empty)) {
        return current.length > 0
      }
      return current !== empty
    },
  )
}

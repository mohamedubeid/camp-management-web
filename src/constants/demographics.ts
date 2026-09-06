import type { FamilyRole, Gender, MaritalStatus } from '@/types/entities'

/** Completed years at which a living person counts as elderly (كبار السن). */
export const ELDERLY_MIN_AGE = 60

/** Inclusive max completed years for a living person to count as a child (أطفال). */
export const CHILD_MAX_AGE = 18

export const FAMILY_ROLE_OPTIONS: {
  value: FamilyRole
  labelKey: string
}[] = [
  { value: 'HUSBAND', labelKey: 'demographics.roles.husband' },
  { value: 'WIFE', labelKey: 'demographics.roles.wife' },
  { value: 'CHILD', labelKey: 'demographics.roles.child' },
  { value: 'SINGLE_WOMAN', labelKey: 'demographics.roles.singleWoman' },
  {
    value: 'SINGLE_FAMILY_PROVIDER',
    labelKey: 'demographics.roles.singleFamilyProvider',
  },
]

export const GENDER_OPTIONS: { value: Gender; labelKey: string }[] = [
  { value: 'MALE', labelKey: 'demographics.genders.male' },
  { value: 'FEMALE', labelKey: 'demographics.genders.female' },
]

export const MARITAL_STATUS_OPTIONS: {
  value: MaritalStatus
  labelKey: string
}[] = [
  { value: 'SINGLE', labelKey: 'demographics.marital.single' },
  { value: 'MARRIED', labelKey: 'demographics.marital.married' },
  { value: 'WIDOWED', labelKey: 'demographics.marital.widowed' },
  { value: 'DIVORCED', labelKey: 'demographics.marital.divorced' },
  { value: 'POLYGAMOUS', labelKey: 'demographics.marital.polygamous' },
]

export function personDisplayName(person: {
  firstName: string
  fatherName: string
  lastName: string
}): string {
  return [person.firstName, person.fatherName, person.lastName]
    .filter(Boolean)
    .join(' ')
}

import type { FamilyRole, Gender, MaritalStatus } from '@/types/entities'

export const FAMILY_ROLE_OPTIONS: { value: FamilyRole; label: string }[] = [
  { value: 'HUSBAND', label: 'Husband' },
  { value: 'WIFE', label: 'Wife' },
  { value: 'CHILD', label: 'Child' },
  { value: 'SINGLE_WOMAN', label: 'Single woman' },
]

export const GENDER_OPTIONS: { value: Gender; label: string }[] = [
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
]

export const MARITAL_STATUS_OPTIONS: {
  value: MaritalStatus
  label: string
}[] = [
  { value: 'SINGLE', label: 'Single' },
  { value: 'MARRIED', label: 'Married' },
  { value: 'WIDOWED', label: 'Widowed' },
  { value: 'DIVORCED', label: 'Divorced' },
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

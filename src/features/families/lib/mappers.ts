import type { FamilyFormValues } from '@/features/families/schemas/family.schema'
import type { PersonFormValues } from '@/features/people/schemas/person.schema'
import type { PersonInput } from '@/repositories/person.repository'
import type { MaritalStatus } from '@/types/entities'

export function emptyToNull(value?: string) {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

export function toFamilyInput(values: FamilyFormValues) {
  return {
    sectionId: values.sectionId,
    phone: emptyToNull(values.phone),
    alternatePhone: emptyToNull(values.alternatePhone),
    originalGovernorateId: emptyToNull(values.originalGovernorateId),
    originalCityId: emptyToNull(values.originalCityId),
    originalAddressDetails: emptyToNull(values.originalAddressDetails),
    notes: emptyToNull(values.notes),
    headPersonId: emptyToNull(values.headPersonId),
  }
}

export function toPersonInput(
  familyId: string,
  values: PersonFormValues,
): PersonInput {
  const maritalStatus = emptyToNull(values.maritalStatus)

  return {
    familyId,
    familyRole: values.familyRole,
    nationalId: emptyToNull(values.nationalId),
    firstName: values.firstName.trim(),
    fatherName: values.fatherName.trim(),
    grandfatherName: emptyToNull(values.grandfatherName),
    lastName: values.lastName.trim(),
    gender: values.gender,
    birthDate: emptyToNull(values.birthDate),
    maritalStatus: maritalStatus as MaritalStatus | null,
    occupation: emptyToNull(values.occupation),
    student: values.student,
    isPregnant: values.isPregnant,
    pregnancyMonth:
      values.isPregnant && values.pregnancyMonth
        ? Number(values.pregnancyMonth)
        : null,
    isBreastfeeding: values.isBreastfeeding,
    isDeceased: values.isDeceased,
    dateOfDeath: values.isDeceased ? emptyToNull(values.dateOfDeath) : null,
    healthNotes: emptyToNull(values.healthNotes),
    notes: emptyToNull(values.notes),
  }
}

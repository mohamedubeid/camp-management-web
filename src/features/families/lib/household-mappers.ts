import {
  createEmptyMember,
  defaultMaritalForRole,
  type HouseholdFormValues,
  type MemberFormValues,
} from '@/features/families/schemas/household.schema'
import { toDateInputValue } from '@/lib/utils'
import type { PersonInput } from '@/repositories/person.repository'
import type {
  Family,
  MaritalStatus,
  Person,
  PersonDisability,
  PersonDisease,
  PersonNeed,
  PersonSpecialCondition,
} from '@/types/entities'

export function emptyToNull(value?: string) {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

export type MemberHealthPayload = {
  diseaseIds: string[]
  disabilityIds: string[]
  specialConditions: { specialConditionId: string; notes: string | null }[]
  needIds: string[]
}

export type HouseholdMemberSave = {
  id?: string
  person: Omit<PersonInput, 'familyId'>
  health: MemberHealthPayload
}

export type HouseholdSaveInput = {
  familyId?: string
  sectionId: string
  phone: string | null
  alternatePhone: string | null
  originalGovernorateId: string | null
  originalCityId: string | null
  originalAddressDetails: string | null
  notes: string | null
  members: HouseholdMemberSave[]
}

export function healthPayloadFromMember(
  values: MemberFormValues,
): MemberHealthPayload {
  const notes = emptyToNull(values.health.specialConditionNotes)
  return {
    diseaseIds:
      values.health.hasDiseases && values.health.diseaseIds.length > 0
        ? values.health.diseaseIds
        : [],
    disabilityIds:
      values.health.hasDisabilities && values.health.disabilityIds.length > 0
        ? values.health.disabilityIds
        : [],
    needIds:
      values.health.hasDisabilities && values.health.needIds.length > 0
        ? values.health.needIds
        : [],
    specialConditions:
      values.health.hasSpecialConditions &&
      values.health.specialConditionIds.length > 0
        ? values.health.specialConditionIds.map((specialConditionId) => ({
            specialConditionId,
            notes,
          }))
        : [],
  }
}

export function toPersonFieldsFromMember(
  values: MemberFormValues,
  options?: { forceLiving?: boolean },
): Omit<PersonInput, 'familyId'> {
  const maritalStatus = emptyToNull(values.maritalStatus)
  const isDeceased = options?.forceLiving ? false : values.isDeceased

  return {
    familyRole: values.familyRole,
    nationalId: emptyToNull(values.nationalId),
    firstName: values.firstName.trim(),
    fatherName: values.fatherName.trim(),
    grandfatherName: emptyToNull(values.grandfatherName),
    lastName: values.lastName.trim(),
    gender: values.gender,
    birthDate: emptyToNull(toDateInputValue(values.birthDate)),
    maritalStatus: maritalStatus as MaritalStatus | null,
    occupation: emptyToNull(values.occupation),
    student: values.student,
    isPregnant: values.isPregnant,
    pregnancyMonth:
      values.isPregnant && values.pregnancyMonth
        ? Number(values.pregnancyMonth)
        : null,
    isBreastfeeding: values.isBreastfeeding,
    isDeceased,
    dateOfDeath: isDeceased
      ? emptyToNull(toDateInputValue(values.dateOfDeath))
      : null,
    healthNotes: emptyToNull(values.healthNotes),
    notes: emptyToNull(values.notes),
  }
}

export function toHouseholdSaveInput(
  values: HouseholdFormValues,
  familyId?: string,
): HouseholdSaveInput {
  const head = values.members[0]
  return {
    familyId,
    sectionId: values.sectionId,
    phone: emptyToNull(head?.phone),
    alternatePhone: emptyToNull(head?.alternatePhone),
    originalGovernorateId: emptyToNull(head?.originalGovernorateId),
    originalCityId: emptyToNull(head?.originalCityId),
    originalAddressDetails: emptyToNull(head?.originalAddressDetails),
    notes: emptyToNull(values.notes),
    members: values.members.map((member, index) => ({
      id: member.id?.trim() ? member.id : undefined,
      person: toPersonFieldsFromMember(member, { forceLiving: index === 0 }),
      health: healthPayloadFromMember(member),
    })),
  }
}

export function memberFormFromPerson(
  person: Person,
  health?: {
    diseases: PersonDisease[]
    disabilities: PersonDisability[]
    specialConditions: PersonSpecialCondition[]
    needs?: PersonNeed[]
  },
  familyContact?: Pick<
    Family,
    | 'phone'
    | 'alternatePhone'
    | 'originalGovernorateId'
    | 'originalCityId'
    | 'originalAddressDetails'
  >,
): MemberFormValues {
  const diseaseIds = health?.diseases.map((row) => row.diseaseId) ?? []
  const disabilityIds =
    health?.disabilities.map((row) => row.disabilityTypeId) ?? []
  const needIds = health?.needs?.map((row) => row.needId) ?? []
  const specialConditionIds =
    health?.specialConditions.map((row) => row.specialConditionId) ?? []
  const specialConditionNotes =
    health?.specialConditions.find((row) => row.notes?.trim())?.notes ?? ''

  return createEmptyMember({
    id: person.id,
    familyRole: person.familyRole,
    nationalId: person.nationalId ?? '',
    firstName: person.firstName,
    fatherName: person.fatherName,
    grandfatherName: person.grandfatherName ?? '',
    lastName: person.lastName,
    gender: person.gender,
    birthDate: toDateInputValue(person.birthDate),
    maritalStatus: person.maritalStatus ?? defaultMaritalForRole(person.familyRole),
    occupation: person.occupation ?? '',
    phone: familyContact?.phone ?? '',
    alternatePhone: familyContact?.alternatePhone ?? '',
    originalGovernorateId: familyContact?.originalGovernorateId ?? '',
    originalCityId: familyContact?.originalCityId ?? '',
    originalAddressDetails: familyContact?.originalAddressDetails ?? '',
    student: person.student,
    isPregnant: person.isPregnant,
    pregnancyMonth:
      person.pregnancyMonth != null ? String(person.pregnancyMonth) : '',
    isBreastfeeding: person.isBreastfeeding,
    isDeceased: person.isDeceased,
    dateOfDeath: toDateInputValue(person.dateOfDeath),
    healthNotes: person.healthNotes ?? '',
    notes: person.notes ?? '',
    health: {
      hasDiseases: diseaseIds.length > 0,
      diseaseIds,
      hasDisabilities: disabilityIds.length > 0,
      disabilityIds,
      needIds,
      hasSpecialConditions: specialConditionIds.length > 0,
      specialConditionIds,
      specialConditionNotes,
    },
  })
}

export function householdFormFromExisting(
  family: Family,
  people: Person[],
  healthByPersonId: Record<
    string,
    {
      diseases: PersonDisease[]
      disabilities: PersonDisability[]
      specialConditions: PersonSpecialCondition[]
      needs?: PersonNeed[]
    }
  >,
): HouseholdFormValues {
  const headId = family.headPersonId
  const ordered = [...people].sort((a, b) => {
    if (a.id === headId) return -1
    if (b.id === headId) return 1
    return a.createdAt.localeCompare(b.createdAt)
  })

  const members =
    ordered.length > 0
      ? ordered.map((person, index) =>
          memberFormFromPerson(
            person,
            healthByPersonId[person.id],
            index === 0
              ? family
              : undefined,
          ),
        )
      : [createEmptyMember({ familyRole: 'HUSBAND' })]

  // Ensure family contact fields sit on the head card
  if (members[0]) {
    members[0] = {
      ...members[0],
      phone: family.phone ?? '',
      alternatePhone: family.alternatePhone ?? '',
      originalGovernorateId: family.originalGovernorateId ?? '',
      originalCityId: family.originalCityId ?? '',
      originalAddressDetails: family.originalAddressDetails ?? '',
    }
  }

  return {
    sectionId: family.sectionId,
    notes: family.notes ?? '',
    members,
  }
}

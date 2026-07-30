import { z } from 'zod'

import type { FamilyRole, Gender, MaritalStatus } from '@/types/entities'

const familyRoleSchema = z.enum(['HUSBAND', 'WIFE', 'CHILD', 'SINGLE_WOMAN'])
const genderSchema = z.enum(['MALE', 'FEMALE'])
const maritalStatusSchema = z.enum(['SINGLE', 'MARRIED', 'WIDOWED', 'DIVORCED'])

export const memberHealthSchema = z.object({
  hasDiseases: z.boolean(),
  diseaseIds: z.array(z.string()),
  hasDisabilities: z.boolean(),
  disabilityIds: z.array(z.string()),
  hasSpecialConditions: z.boolean(),
  specialConditionIds: z.array(z.string()),
  specialConditionNotes: z
    .string()
    .trim()
    .max(2000)
    .optional()
    .or(z.literal('')),
})

export const memberFormSchema = z
  .object({
    /** Existing person id when editing */
    id: z.string().optional().or(z.literal('')),
    familyRole: familyRoleSchema,
    nationalId: z.string().trim().max(50).optional().or(z.literal('')),
    firstName: z.string().trim().min(1, 'validation.firstNameRequired').max(100),
    fatherName: z
      .string()
      .trim()
      .min(1, 'validation.fatherNameRequired')
      .max(100),
    grandfatherName: z.string().trim().max(100).optional().or(z.literal('')),
    lastName: z.string().trim().min(1, 'validation.lastNameRequired').max(100),
    gender: genderSchema,
    birthDate: z.string().optional().or(z.literal('')),
    maritalStatus: maritalStatusSchema.optional().or(z.literal('')),
    occupation: z.string().trim().max(150).optional().or(z.literal('')),
    /** Family-level contact fields — collected on head card */
    phone: z.string().trim().max(50).optional().or(z.literal('')),
    alternatePhone: z.string().trim().max(50).optional().or(z.literal('')),
    originalGovernorateId: z.string().optional().or(z.literal('')),
    originalCityId: z.string().optional().or(z.literal('')),
    originalAddressDetails: z
      .string()
      .trim()
      .max(2000)
      .optional()
      .or(z.literal('')),
    student: z.boolean(),
    isPregnant: z.boolean(),
    pregnancyMonth: z.string().optional().or(z.literal('')),
    isBreastfeeding: z.boolean(),
    isDeceased: z.boolean(),
    dateOfDeath: z.string().optional().or(z.literal('')),
    healthNotes: z.string().trim().max(2000).optional().or(z.literal('')),
    notes: z.string().trim().max(2000).optional().or(z.literal('')),
    health: memberHealthSchema,
  })
  .superRefine((values, ctx) => {
    if (values.isPregnant && values.gender !== 'FEMALE') {
      ctx.addIssue({
        code: 'custom',
        path: ['isPregnant'],
        message: 'validation.pregnancyFemaleOnly',
      })
    }

    if (values.isBreastfeeding && values.gender !== 'FEMALE') {
      ctx.addIssue({
        code: 'custom',
        path: ['isBreastfeeding'],
        message: 'validation.breastfeedingFemaleOnly',
      })
    }

    if (values.isPregnant) {
      const month = Number(values.pregnancyMonth)
      if (
        !values.pregnancyMonth ||
        Number.isNaN(month) ||
        month < 1 ||
        month > 9
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['pregnancyMonth'],
          message: 'validation.pregnancyMonth',
        })
      }
    }

    if (values.isDeceased && !values.dateOfDeath) {
      ctx.addIssue({
        code: 'custom',
        path: ['dateOfDeath'],
        message: 'validation.dateOfDeathRequired',
      })
    }

    if (values.health.hasDiseases && values.health.diseaseIds.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['health', 'diseaseIds'],
        message: 'validation.selectDiseases',
      })
    }

    if (
      values.health.hasDisabilities &&
      values.health.disabilityIds.length === 0
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['health', 'disabilityIds'],
        message: 'validation.selectDisabilities',
      })
    }

    if (
      values.health.hasSpecialConditions &&
      values.health.specialConditionIds.length === 0
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['health', 'specialConditionIds'],
        message: 'validation.selectSpecialConditions',
      })
    }
  })

export type MemberFormValues = z.infer<typeof memberFormSchema>

export const householdFormSchema = z
  .object({
    sectionId: z.string().min(1, 'validation.sectionRequired'),
    notes: z.string().trim().max(2000).optional().or(z.literal('')),
    members: z.array(memberFormSchema).min(1, 'validation.membersRequired'),
  })
  .superRefine((values, ctx) => {
    const head = values.members[0]
    if (!head) return

    if (!head.nationalId?.trim()) {
      ctx.addIssue({
        code: 'custom',
        path: ['members', 0, 'nationalId'],
        message: 'validation.headNationalIdRequired',
      })
    }

    if (!head.phone?.trim()) {
      ctx.addIssue({
        code: 'custom',
        path: ['members', 0, 'phone'],
        message: 'validation.phoneRequired',
      })
    }
  })

export type HouseholdFormValues = z.infer<typeof householdFormSchema>

export function defaultGenderForRole(role: FamilyRole): Gender {
  if (role === 'HUSBAND') return 'MALE'
  if (role === 'WIFE' || role === 'SINGLE_WOMAN') return 'FEMALE'
  return 'MALE'
}

export function defaultMaritalForRole(role: FamilyRole): MaritalStatus {
  if (role === 'HUSBAND' || role === 'WIFE') return 'MARRIED'
  return 'SINGLE'
}

export function createEmptyMember(
  overrides?: Partial<MemberFormValues>,
): MemberFormValues {
  const familyRole = overrides?.familyRole ?? 'HUSBAND'
  return {
    id: '',
    familyRole,
    nationalId: '',
    firstName: '',
    fatherName: '',
    grandfatherName: '',
    lastName: '',
    gender: defaultGenderForRole(familyRole),
    birthDate: '',
    maritalStatus: defaultMaritalForRole(familyRole),
    occupation: '',
    phone: '',
    alternatePhone: '',
    originalGovernorateId: '',
    originalCityId: '',
    originalAddressDetails: '',
    student: false,
    isPregnant: false,
    pregnancyMonth: '',
    isBreastfeeding: false,
    isDeceased: false,
    dateOfDeath: '',
    healthNotes: '',
    notes: '',
    health: {
      hasDiseases: false,
      diseaseIds: [],
      hasDisabilities: false,
      disabilityIds: [],
      hasSpecialConditions: false,
      specialConditionIds: [],
      specialConditionNotes: '',
    },
    ...overrides,
  }
}

export function createEmptyHousehold(
  sectionId = '',
): HouseholdFormValues {
  return {
    sectionId,
    notes: '',
    members: [createEmptyMember({ familyRole: 'HUSBAND' })],
  }
}

export function ageFromBirthDate(birthDate: string | undefined): number | null {
  if (!birthDate?.trim()) return null
  const born = new Date(birthDate)
  if (Number.isNaN(born.getTime())) return null
  const today = new Date()
  let age = today.getFullYear() - born.getFullYear()
  const monthDiff = today.getMonth() - born.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < born.getDate())) {
    age -= 1
  }
  return age < 0 ? null : age
}

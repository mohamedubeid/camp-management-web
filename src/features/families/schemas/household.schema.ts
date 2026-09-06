import { z } from 'zod'

import { FIELD_LIMITS } from '@/constants/field-limits'
import {
  isValidGazaMobile,
  isValidPalestinianId,
} from '@/lib/validation/gaza'
import { toDateInputValue } from '@/lib/utils'
import type { FamilyRole, Gender, MaritalStatus } from '@/types/entities'

const familyRoleSchema = z.enum([
  'HUSBAND',
  'WIFE',
  'CHILD',
  'SINGLE_WOMAN',
  'SINGLE_FAMILY_PROVIDER',
])

/** Minimum age (years) required for the single-woman household role. */
export const SINGLE_WOMAN_MIN_AGE = 40

const genderSchema = z.enum(['MALE', 'FEMALE'])
const maritalStatusSchema = z.enum([
  'SINGLE',
  'MARRIED',
  'WIDOWED',
  'DIVORCED',
  'POLYGAMOUS',
])

export const memberHealthSchema = z.object({
  hasDiseases: z.boolean(),
  diseaseIds: z.array(z.string()),
  hasDisabilities: z.boolean(),
  disabilityIds: z.array(z.string()),
  needIds: z.array(z.string()),
  hasSpecialConditions: z.boolean(),
  specialConditionIds: z.array(z.string()),
  specialConditionNotes: z
    .string()
    .trim()
    .max(FIELD_LIMITS.notes, 'validation.notesTooLong')
    .optional()
    .or(z.literal('')),
})

export const memberFormSchema = z
  .object({
    /** Existing person id when editing */
    id: z.string().optional().or(z.literal('')),
    familyRole: familyRoleSchema,
    nationalId: z
      .string()
      .trim()
      .max(FIELD_LIMITS.nationalId, 'validation.nationalIdFormat')
      .optional()
      .or(z.literal('')),
    firstName: z
      .string()
      .trim()
      .min(1, 'validation.firstNameRequired')
      .max(FIELD_LIMITS.name, 'validation.nameTooLong'),
    fatherName: z
      .string()
      .trim()
      .min(1, 'validation.fatherNameRequired')
      .max(FIELD_LIMITS.name, 'validation.nameTooLong'),
    grandfatherName: z
      .string()
      .trim()
      .max(FIELD_LIMITS.name, 'validation.nameTooLong')
      .optional()
      .or(z.literal('')),
    lastName: z
      .string()
      .trim()
      .min(1, 'validation.lastNameRequired')
      .max(FIELD_LIMITS.name, 'validation.nameTooLong'),
    gender: genderSchema,
    birthDate: z.string().trim().min(1, 'validation.birthDateRequired'),
    maritalStatus: maritalStatusSchema.optional().or(z.literal('')),
    occupation: z
      .string()
      .trim()
      .max(FIELD_LIMITS.occupation, 'validation.occupationTooLong')
      .optional()
      .or(z.literal('')),
    /** Family-level contact fields — collected on head card */
    phone: z
      .string()
      .trim()
      .max(FIELD_LIMITS.phone, 'validation.phoneFormat')
      .optional()
      .or(z.literal('')),
    alternatePhone: z
      .string()
      .trim()
      .max(FIELD_LIMITS.phone, 'validation.phoneFormat')
      .optional()
      .or(z.literal('')),
    originalGovernorateId: z.string().optional().or(z.literal('')),
    originalCityId: z.string().optional().or(z.literal('')),
    originalAddressDetails: z
      .string()
      .trim()
      .max(FIELD_LIMITS.notes, 'validation.addressDetailsTooLong')
      .optional()
      .or(z.literal('')),
    student: z.boolean(),
    isPregnant: z.boolean(),
    pregnancyMonth: z.string().optional().or(z.literal('')),
    isBreastfeeding: z.boolean(),
    isDeceased: z.boolean(),
    dateOfDeath: z.string().optional().or(z.literal('')),
    healthNotes: z
      .string()
      .trim()
      .max(FIELD_LIMITS.notes, 'validation.notesTooLong')
      .optional()
      .or(z.literal('')),
    notes: z
      .string()
      .trim()
      .max(FIELD_LIMITS.notes, 'validation.notesTooLong')
      .optional()
      .or(z.literal('')),
    health: memberHealthSchema,
  })
  .superRefine((values, ctx) => {
    const nationalId = values.nationalId?.trim() ?? ''
    if (values.familyRole === 'WIFE' && !nationalId) {
      ctx.addIssue({
        code: 'custom',
        path: ['nationalId'],
        message: 'validation.wifeNationalIdRequired',
      })
    } else if (nationalId && !isValidPalestinianId(nationalId)) {
      ctx.addIssue({
        code: 'custom',
        path: ['nationalId'],
        message: 'validation.nationalIdFormat',
      })
    }

    const phone = values.phone?.trim() ?? ''
    if (phone && !isValidGazaMobile(phone)) {
      ctx.addIssue({
        code: 'custom',
        path: ['phone'],
        message: 'validation.phoneFormat',
      })
    }

    const alternatePhone = values.alternatePhone?.trim() ?? ''
    if (alternatePhone && !isValidGazaMobile(alternatePhone)) {
      ctx.addIssue({
        code: 'custom',
        path: ['alternatePhone'],
        message: 'validation.phoneFormat',
      })
    }

    if (values.isPregnant) {
      if (values.gender !== 'FEMALE') {
        ctx.addIssue({
          code: 'custom',
          path: ['isPregnant'],
          message: 'validation.pregnancyFemaleOnly',
        })
      } else if (!canHavePregnancy(values.familyRole, values.gender)) {
        ctx.addIssue({
          code: 'custom',
          path: ['isPregnant'],
          message: 'validation.pregnancyWifeOnly',
        })
      }
    }

    if (values.isBreastfeeding) {
      if (values.gender !== 'FEMALE') {
        ctx.addIssue({
          code: 'custom',
          path: ['isBreastfeeding'],
          message: 'validation.breastfeedingFemaleOnly',
        })
      } else if (!canHavePregnancy(values.familyRole, values.gender)) {
        ctx.addIssue({
          code: 'custom',
          path: ['isBreastfeeding'],
          message: 'validation.breastfeedingWifeOnly',
        })
      }
    }

    if (values.isPregnant && canHavePregnancy(values.familyRole, values.gender)) {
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

    if (values.student && values.occupation?.trim()) {
      ctx.addIssue({
        code: 'custom',
        path: ['occupation'],
        message: 'validation.studentOccupationConflict',
      })
    }

    const birthDate = values.birthDate?.trim() ?? ''
    if (birthDate) {
      const born = new Date(birthDate)
      if (Number.isNaN(born.getTime())) {
        ctx.addIssue({
          code: 'custom',
          path: ['birthDate'],
          message: 'validation.birthDateInvalid',
        })
      } else {
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        born.setHours(0, 0, 0, 0)
        if (born >= today) {
          ctx.addIssue({
            code: 'custom',
            path: ['birthDate'],
            message: 'validation.birthDateMustBePast',
          })
        } else if (values.familyRole === 'SINGLE_WOMAN') {
          const age = ageFromBirthDate(birthDate)
          if (age != null && age < SINGLE_WOMAN_MIN_AGE) {
            ctx.addIssue({
              code: 'custom',
              path: ['birthDate'],
              message: 'validation.singleWomanMinAge',
            })
          }
        }
      }
    }

    if (values.isDeceased && !values.dateOfDeath) {
      ctx.addIssue({
        code: 'custom',
        path: ['dateOfDeath'],
        message: 'validation.dateOfDeathRequired',
      })
    }
  })

export type MemberFormValues = z.infer<typeof memberFormSchema>

/** nationalId → personId for active people already stored */
type ExistingNationalIds =
  | Map<string, string>
  | (() => Map<string, string>)

export function createMemberFormSchema(
  existingByNationalId: ExistingNationalIds = new Map(),
  excludePersonId?: string,
) {
  return memberFormSchema.superRefine((values, ctx) => {
    const nationalId = values.nationalId?.trim() ?? ''
    if (!nationalId) return

    const ownedIds =
      typeof existingByNationalId === 'function'
        ? existingByNationalId()
        : existingByNationalId

    const ownerId = ownedIds.get(nationalId)
    const memberId = values.id?.trim() || excludePersonId || ''
    if (ownerId && ownerId !== memberId) {
      ctx.addIssue({
        code: 'custom',
        path: ['nationalId'],
        message: 'validation.nationalIdUnique',
      })
    }
  })
}

const householdFormObjectSchema = z.object({
  sectionId: z.string().min(1, 'validation.sectionRequired'),
  notes: z
    .string()
    .trim()
    .max(FIELD_LIMITS.notes, 'validation.notesTooLong')
    .optional()
    .or(z.literal('')),
  members: z.array(memberFormSchema).min(1, 'validation.membersRequired'),
})

function refineHouseholdHead(
  values: z.infer<typeof householdFormObjectSchema>,
  ctx: z.RefinementCtx,
) {
  const head = values.members[0]
  if (!head) return

  const nationalId = head.nationalId?.trim() ?? ''
  if (!nationalId) {
    ctx.addIssue({
      code: 'custom',
      path: ['members', 0, 'nationalId'],
      message: 'validation.headNationalIdRequired',
    })
  } else if (!isValidPalestinianId(nationalId)) {
    ctx.addIssue({
      code: 'custom',
      path: ['members', 0, 'nationalId'],
      message: 'validation.nationalIdFormat',
    })
  }

  const phone = head.phone?.trim() ?? ''
  if (!phone) {
    ctx.addIssue({
      code: 'custom',
      path: ['members', 0, 'phone'],
      message: 'validation.phoneRequired',
    })
  } else if (!isValidGazaMobile(phone)) {
    ctx.addIssue({
      code: 'custom',
      path: ['members', 0, 'phone'],
      message: 'validation.phoneFormat',
    })
  }
}

export function createHouseholdFormSchema(
  existingByNationalId: ExistingNationalIds = new Map(),
) {
  return householdFormObjectSchema.superRefine((values, ctx) => {
    refineHouseholdHead(values, ctx)

    const providerIndexes = values.members
      .map((member, index) =>
        member.familyRole === 'SINGLE_FAMILY_PROVIDER' ? index : -1,
      )
      .filter((index) => index >= 0)
    if (providerIndexes.length > 1) {
      for (const index of providerIndexes.slice(1)) {
        ctx.addIssue({
          code: 'custom',
          path: ['members', index, 'familyRole'],
          message: 'validation.singleFamilyProviderUnique',
        })
      }
    }

    values.members.forEach((member, index) => {
      if (index === 0) return
      if (member.familyRole === 'SINGLE_FAMILY_PROVIDER') {
        ctx.addIssue({
          code: 'custom',
          path: ['members', index, 'familyRole'],
          message: 'validation.singleFamilyProviderHeadOnly',
        })
      }
    })

    const ownedIds =
      typeof existingByNationalId === 'function'
        ? existingByNationalId()
        : existingByNationalId

    const seenInForm = new Map<string, number>()
    values.members.forEach((member, index) => {
      const nationalId = member.nationalId?.trim() ?? ''
      if (!nationalId) return

      const earlierIndex = seenInForm.get(nationalId)
      if (earlierIndex !== undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['members', index, 'nationalId'],
          message: 'validation.nationalIdUnique',
        })
      } else {
        seenInForm.set(nationalId, index)
      }

      const ownerId = ownedIds.get(nationalId)
      const memberId = member.id?.trim() ?? ''
      if (ownerId && ownerId !== memberId) {
        ctx.addIssue({
          code: 'custom',
          path: ['members', index, 'nationalId'],
          message: 'validation.nationalIdUnique',
        })
      }
    })
  })
}

export const householdFormSchema = createHouseholdFormSchema()

export type HouseholdFormValues = z.infer<typeof householdFormObjectSchema>

export function canHavePregnancy(
  role: FamilyRole,
  gender: Gender | undefined,
): boolean {
  if (gender !== 'FEMALE') return false
  return role === 'WIFE' || role === 'SINGLE_FAMILY_PROVIDER'
}

export function defaultGenderForRole(role: FamilyRole): Gender | null {
  if (role === 'HUSBAND') return 'MALE'
  if (role === 'WIFE' || role === 'SINGLE_WOMAN') return 'FEMALE'
  if (role === 'SINGLE_FAMILY_PROVIDER') return null
  return 'MALE'
}

export function defaultMaritalForRole(role: FamilyRole): MaritalStatus {
  if (role === 'HUSBAND' || role === 'WIFE') return 'MARRIED'
  return 'SINGLE'
}

/** When repairing a missing head: provider first, then typical adults. */
export const NULL_HEAD_ROLE_PRIORITY: FamilyRole[] = [
  'SINGLE_FAMILY_PROVIDER',
  'HUSBAND',
  'WIFE',
  'SINGLE_WOMAN',
]

export function pickHeadPersonId<T extends { id: string; familyRole: FamilyRole }>(
  members: T[],
  fallbackId: string,
): string {
  for (const role of NULL_HEAD_ROLE_PRIORITY) {
    const match = members.find((member) => member.familyRole === role)
    if (match) return match.id
  }
  return fallbackId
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
    gender: defaultGenderForRole(familyRole) ?? 'MALE',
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
      needIds: [],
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
  const parts = agePartsFromBirthDate(birthDate)
  return parts ? parts.years : null
}

/** Total completed months since birth (years × 12 + months). */
export function ageInMonthsFromBirthDate(
  birthDate: string | undefined,
): number | null {
  const parts = agePartsFromBirthDate(birthDate)
  if (!parts) return null
  return parts.years * 12 + parts.months
}

/** Completed years and months since birth (Gregorian). */
export function agePartsFromBirthDate(
  birthDate: string | undefined,
): { years: number; months: number } | null {
  const dateOnly = toDateInputValue(birthDate)
  if (!dateOnly) return null
  const year = Number(dateOnly.slice(0, 4))
  const month = Number(dateOnly.slice(5, 7))
  const day = Number(dateOnly.slice(8, 10))
  const born = new Date(year, month - 1, day)
  if (
    born.getFullYear() !== year ||
    born.getMonth() !== month - 1 ||
    born.getDate() !== day
  ) {
    return null
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  let years = today.getFullYear() - born.getFullYear()
  let months = today.getMonth() - born.getMonth()
  if (today.getDate() < born.getDate()) {
    months -= 1
  }
  if (months < 0) {
    years -= 1
    months += 12
  }
  if (years < 0) return null
  return { years, months }
}

/** Human-readable age: years, or months when under 1 year. */
export function formatAgeFromBirthDate(
  birthDate: string | undefined,
  t: (key: string, options?: Record<string, unknown>) => string,
): string | null {
  const parts = agePartsFromBirthDate(birthDate)
  if (!parts) return null
  if (parts.years >= 1) {
    return t('families.details.ageYears', { age: parts.years })
  }
  if (parts.months <= 0) {
    return t('families.details.ageLessThanMonth')
  }
  return t('families.details.ageMonths', { age: parts.months })
}

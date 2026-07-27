import { z } from 'zod'

const familyRoleSchema = z.enum(['HUSBAND', 'WIFE', 'CHILD', 'SINGLE_WOMAN'])
const genderSchema = z.enum(['MALE', 'FEMALE'])
const maritalStatusSchema = z.enum(['SINGLE', 'MARRIED', 'WIDOWED', 'DIVORCED'])

export const personFormSchema = z
  .object({
    familyRole: familyRoleSchema,
    nationalId: z.string().trim().max(50).optional().or(z.literal('')),
    firstName: z.string().trim().min(1, 'First name is required').max(100),
    fatherName: z.string().trim().min(1, 'Father name is required').max(100),
    grandfatherName: z.string().trim().max(100).optional().or(z.literal('')),
    lastName: z.string().trim().min(1, 'Last name is required').max(100),
    gender: genderSchema,
    birthDate: z.string().optional().or(z.literal('')),
    maritalStatus: maritalStatusSchema.optional().or(z.literal('')),
    occupation: z.string().trim().max(150).optional().or(z.literal('')),
    student: z.boolean(),
    isPregnant: z.boolean(),
    pregnancyMonth: z.string().optional().or(z.literal('')),
    isBreastfeeding: z.boolean(),
    isDeceased: z.boolean(),
    dateOfDeath: z.string().optional().or(z.literal('')),
    healthNotes: z.string().trim().max(2000).optional().or(z.literal('')),
    notes: z.string().trim().max(2000).optional().or(z.literal('')),
    setAsHead: z.boolean().optional(),
  })
  .superRefine((values, ctx) => {
    if (values.isPregnant && values.gender !== 'FEMALE') {
      ctx.addIssue({
        code: 'custom',
        path: ['isPregnant'],
        message: 'Pregnancy applies to female members only',
      })
    }

    if (values.isBreastfeeding && values.gender !== 'FEMALE') {
      ctx.addIssue({
        code: 'custom',
        path: ['isBreastfeeding'],
        message: 'Breastfeeding applies to female members only',
      })
    }

    if (values.isPregnant) {
      const month = Number(values.pregnancyMonth)
      if (!values.pregnancyMonth || Number.isNaN(month) || month < 1 || month > 9) {
        ctx.addIssue({
          code: 'custom',
          path: ['pregnancyMonth'],
          message: 'Enter pregnancy month between 1 and 9',
        })
      }
    }

    if (values.isDeceased && !values.dateOfDeath) {
      ctx.addIssue({
        code: 'custom',
        path: ['dateOfDeath'],
        message: 'Date of death is required when marked deceased',
      })
    }
  })

export type PersonFormValues = z.infer<typeof personFormSchema>

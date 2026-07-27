import { z } from 'zod'

export const familyFormSchema = z.object({
  sectionId: z.string().min(1, 'Section is required'),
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
  notes: z.string().trim().max(2000).optional().or(z.literal('')),
  headPersonId: z.string().optional().or(z.literal('')),
})

export type FamilyFormValues = z.infer<typeof familyFormSchema>

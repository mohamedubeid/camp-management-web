import { z } from 'zod'

export const sectionFormSchema = z.object({
  campId: z.string().trim().min(1, 'validation.campRequired'),
  name: z.string().trim().min(1, 'validation.sectionNameRequired').max(255),
  code: z.string().trim().max(50).optional().or(z.literal('')),
  notes: z.string().trim().max(2000).optional().or(z.literal('')),
})

export type SectionFormValues = z.infer<typeof sectionFormSchema>

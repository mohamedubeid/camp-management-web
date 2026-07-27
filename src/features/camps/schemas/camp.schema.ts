import { z } from 'zod'

export const campFormSchema = z.object({
  name: z.string().trim().min(1, 'validation.campNameRequired').max(255),
  description: z.string().trim().max(2000).optional().or(z.literal('')),
  isActive: z.boolean(),
})

export type CampFormValues = z.infer<typeof campFormSchema>

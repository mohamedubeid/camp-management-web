import { z } from 'zod'

import { FIELD_LIMITS } from '@/constants/field-limits'
import { isValidGazaMobile } from '@/lib/validation/gaza'

const optionalText = (max: number) =>
  z.string().trim().max(max).optional().or(z.literal(''))

export const campFormSchema = z
  .object({
    name: z.string().trim().min(1, 'validation.campNameRequired').max(255),
    description: optionalText(2000),
    managerName: optionalText(150),
    phone: optionalText(FIELD_LIMITS.phone),
    alternatePhone: optionalText(FIELD_LIMITS.phone),
    latitude: optionalText(20),
    longitude: optionalText(20),
    addressDetails: optionalText(2000),
    isActive: z.boolean(),
  })
  .superRefine((values, ctx) => {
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

    const latRaw = values.latitude?.trim() ?? ''
    if (latRaw) {
      const lat = Number(latRaw)
      if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
        ctx.addIssue({
          code: 'custom',
          path: ['latitude'],
          message: 'validation.latitudeInvalid',
        })
      }
    }

    const lngRaw = values.longitude?.trim() ?? ''
    if (lngRaw) {
      const lng = Number(lngRaw)
      if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
        ctx.addIssue({
          code: 'custom',
          path: ['longitude'],
          message: 'validation.longitudeInvalid',
        })
      }
    }

    const hasLat = Boolean(latRaw)
    const hasLng = Boolean(lngRaw)
    if (hasLat !== hasLng) {
      ctx.addIssue({
        code: 'custom',
        path: hasLat ? ['longitude'] : ['latitude'],
        message: 'validation.coordinatesPairRequired',
      })
    }
  })

export type CampFormValues = z.infer<typeof campFormSchema>

export function emptyToNull(value?: string | null): string | null {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

export function parseCoordinate(value?: string | null): number | null {
  const trimmed = value?.trim()
  if (!trimmed) return null
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) ? parsed : null
}

export function campFormValuesToInput(values: CampFormValues) {
  return {
    name: values.name.trim(),
    description: emptyToNull(values.description),
    managerName: emptyToNull(values.managerName),
    phone: emptyToNull(values.phone),
    alternatePhone: emptyToNull(values.alternatePhone),
    latitude: parseCoordinate(values.latitude),
    longitude: parseCoordinate(values.longitude),
    addressDetails: emptyToNull(values.addressDetails),
    isActive: values.isActive,
  }
}

export function formatCoordinate(
  value: number | null | undefined,
): string {
  if (value === null || value === undefined) return ''
  return String(value)
}

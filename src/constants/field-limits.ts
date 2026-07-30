/** Shared max lengths for household / person free-text inputs. */
export const FIELD_LIMITS = {
  name: 100,
  nationalId: 9,
  phone: 10,
  occupation: 150,
  notes: 750,
  pregnancyMonth: 1,
} as const

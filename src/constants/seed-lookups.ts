/**
 * Demo seed content for offline-first development.
 * Replace/extend via Laravel sync later.
 */
export const SEED_LOOKUP_DATA = {
  governorates: [
    {
      name: 'Damascus',
      cities: ['Damascus City', 'Yarmouk'],
    },
    {
      name: 'Rural Damascus',
      cities: ['Douma', 'Darayya', 'Qudsaya'],
    },
    {
      name: 'Aleppo',
      cities: ['Aleppo City', 'Azaz', 'Al-Bab'],
    },
    {
      name: 'Homs',
      cities: ['Homs City', 'Al-Qusayr'],
    },
    {
      name: 'Idlib',
      cities: ['Idlib City', 'Maarat al-Numan'],
    },
    {
      name: 'Latakia',
      cities: ['Latakia City', 'Jableh'],
    },
  ],
  diseases: [
    'Diabetes',
    'Hypertension',
    'Asthma',
    'Tuberculosis',
    'Heart disease',
    'Kidney disease',
    'Cancer',
    'Epilepsy',
  ],
  disabilityTypes: [
    'Visual impairment',
    'Hearing impairment',
    'Physical disability',
    'Intellectual disability',
    'Psychosocial disability',
  ],
  specialConditions: [
    'Orphan',
    'Elderly (60+)',
    'Malnutrition risk',
    'Requires chronic care',
    'Unaccompanied minor',
  ],
} as const

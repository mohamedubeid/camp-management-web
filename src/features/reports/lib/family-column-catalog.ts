import {
  ELDERLY_MIN_AGE,
  GENDER_OPTIONS,
  MARITAL_STATUS_OPTIONS,
} from '@/constants/demographics'
import { ageFromBirthDate } from '@/features/families/schemas/household.schema'
import type {
  Camp,
  Family,
  Gender,
  Governorate,
  Person,
  Section,
} from '@/types/entities'
import type { ReportCellValue } from '@/features/reports/types/report-definition'

export type AgeBandKey = '0_2' | '3_5' | '6_18' | '19_60' | '60_plus'

export type AgeBandCounts = {
  male: number
  female: number
}

export type FamilyReportContext = {
  family: Family
  members: Person[]
  head: Person | null
  wife: Person | null
  /** Second living member with role WIFE, if any */
  secondWife: Person | null
  section: Section | null
  camp: Camp | null
  governorate: Governorate | null
  cityName: string
  familySize: number
  maleCount: number
  femaleCount: number
  /** Living members in age bands 0–18 */
  childrenCount: number
  hasChildren: boolean
  elderlyCount: number
  hasElderly: boolean
  ageBands: Record<AgeBandKey, AgeBandCounts>
  hasDisability: boolean
  hasChronicDisease: boolean
  /** Living members with at least one chronic disease */
  chronicDiseaseCount: number
  /** Living members with at least one disability */
  disabilityCount: number
  /** Living members tagged with a war-injury special condition */
  injuryCount: number
  hasPregnantOrBreastfeeding: boolean
  isWomanHeaded: boolean
  /** Living members with at least one disability */
  disabilityMembers: Person[]
  /** Living members with at least one chronic disease */
  chronicDiseaseMembers: Person[]
  /** Living members who are pregnant or breastfeeding */
  pregnantOrBreastfeedingMembers: Person[]
  /** Living members aged 0–18 */
  childMembers: Person[]
  /** Living members aged 60+ */
  elderlyMembers: Person[]
  /** Person(s) who make the household woman-headed */
  womanHeadedMembers: Person[]
  /** 1-based row index after filtering/sorting */
  rowIndex: number
}

export type TranslateFn = (key: string) => string

export type FamilyColumnCategory =
  | 'identity'
  | 'spouse'
  | 'counts'
  | 'health'
  | 'location'
  | 'other'

export type FamilyColumnDefinition = {
  key: string
  labelKey: string
  /** Parent group label for nested Excel/table headers */
  groupLabelKey?: string
  category: FamilyColumnCategory
  /** Hide from column picker (still usable in presets) */
  hidden?: boolean
  resolve: (ctx: FamilyReportContext, t: TranslateFn) => ReportCellValue
}

const EMPTY_BANDS = (): Record<AgeBandKey, AgeBandCounts> => ({
  '0_2': { male: 0, female: 0 },
  '3_5': { male: 0, female: 0 },
  '6_18': { male: 0, female: 0 },
  '19_60': { male: 0, female: 0 },
  '60_plus': { male: 0, female: 0 },
})

export function personFourPartName(person: {
  firstName: string
  fatherName: string
  grandfatherName?: string | null
  lastName: string
}): string {
  return [
    person.firstName,
    person.fatherName,
    person.grandfatherName,
    person.lastName,
  ]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' ')
}

function genderLabel(t: TranslateFn, gender: Gender | undefined): string {
  if (!gender) return ''
  const option = GENDER_OPTIONS.find((item) => item.value === gender)
  return option ? t(option.labelKey) : gender
}

function maritalLabel(
  t: TranslateFn,
  status: Person['maritalStatus'],
): string {
  if (!status) return ''
  const option = MARITAL_STATUS_OPTIONS.find((item) => item.value === status)
  return option ? t(option.labelKey) : status
}

function flag01(value: boolean): number {
  return value ? 1 : 0
}

function countByAge(
  members: Person[],
  predicate: (age: number) => boolean,
): number {
  let count = 0
  for (const person of members) {
    const age = ageFromBirthDate(person.birthDate ?? undefined)
    if (age == null) continue
    if (predicate(age)) count += 1
  }
  return count
}

function isDisplacedFamily(family: Family): boolean {
  return Boolean(
    family.originalGovernorateId ||
      family.originalCityId ||
      family.originalAddressDetails?.trim(),
  )
}

function ageBandForAge(age: number): AgeBandKey | null {
  if (age < 0) return null
  if (age <= 2) return '0_2'
  if (age <= 5) return '3_5'
  if (age <= 18) return '6_18'
  if (age < ELDERLY_MIN_AGE) return '19_60'
  return '60_plus'
}

export function computeAgeBands(members: Person[]): Record<AgeBandKey, AgeBandCounts> {
  const bands = EMPTY_BANDS()
  for (const person of members) {
    if (person.isDeceased) continue
    const age = ageFromBirthDate(person.birthDate ?? undefined)
    if (age == null) continue
    const band = ageBandForAge(age)
    if (!band) continue
    if (person.gender === 'MALE') bands[band].male += 1
    else if (person.gender === 'FEMALE') bands[band].female += 1
  }
  return bands
}

export function isWomanHeadedHousehold(
  head: Person | null,
  members: Person[],
): boolean {
  if (!head) {
    const living = members.filter((person) => !person.isDeceased)
    return living.length > 0 && living.every((person) => person.gender === 'FEMALE')
  }
  if (head.gender === 'FEMALE') return true
  if (head.familyRole === 'SINGLE_WOMAN') return true
  return false
}

function ageBandColumn(
  band: AgeBandKey,
  gender: 'male' | 'female',
  groupLabelKey: string,
): FamilyColumnDefinition {
  const key = `age_${band}_${gender}`
  return {
    key,
    labelKey:
      gender === 'male'
        ? 'reports.columns.male'
        : 'reports.columns.female',
    groupLabelKey,
    category: 'counts',
    resolve: (ctx) => ctx.ageBands[band][gender],
  }
}

export const FAMILY_COLUMN_CATALOG: FamilyColumnDefinition[] = [
  {
    key: 'row_no',
    labelKey: 'reports.columns.rowNo',
    category: 'identity',
    resolve: (ctx) => ctx.rowIndex,
  },
  {
    key: 'head_name',
    labelKey: 'reports.columns.headName',
    category: 'identity',
    resolve: (ctx) => (ctx.head ? personFourPartName(ctx.head) : ''),
  },
  {
    key: 'head_national_id',
    labelKey: 'reports.columns.headNationalId',
    category: 'identity',
    resolve: (ctx) => ctx.head?.nationalId?.trim() || '',
  },
  {
    key: 'head_gender',
    labelKey: 'reports.columns.headGender',
    category: 'identity',
    resolve: (ctx, t) => genderLabel(t, ctx.head?.gender),
  },
  {
    key: 'head_marital_status',
    labelKey: 'reports.columns.headMaritalStatus',
    category: 'identity',
    resolve: (ctx, t) => maritalLabel(t, ctx.head?.maritalStatus),
  },
  {
    key: 'phone',
    labelKey: 'reports.columns.phone',
    category: 'identity',
    resolve: (ctx) => ctx.family.phone?.trim() || '',
  },
  {
    key: 'alternate_phone',
    labelKey: 'reports.columns.alternatePhone',
    category: 'identity',
    resolve: (ctx) => ctx.family.alternatePhone?.trim() || '',
  },
  {
    key: 'wife_name',
    labelKey: 'reports.columns.wifeName',
    category: 'spouse',
    resolve: (ctx) => (ctx.wife ? personFourPartName(ctx.wife) : ''),
  },
  {
    key: 'wife_national_id',
    labelKey: 'reports.columns.wifeNationalId',
    category: 'spouse',
    resolve: (ctx) => ctx.wife?.nationalId?.trim() || '',
  },
  {
    key: 'second_wife_name',
    labelKey: 'reports.columns.secondWifeName',
    category: 'spouse',
    resolve: (ctx) =>
      ctx.secondWife ? personFourPartName(ctx.secondWife) : '',
  },
  {
    key: 'second_wife_national_id',
    labelKey: 'reports.columns.secondWifeNationalId',
    category: 'spouse',
    resolve: (ctx) => ctx.secondWife?.nationalId?.trim() || '',
  },
  {
    key: 'family_size',
    labelKey: 'reports.columns.familySize',
    category: 'counts',
    resolve: (ctx) => ctx.familySize,
  },
  ageBandColumn('0_2', 'male', 'reports.columns.ageBand0_2'),
  ageBandColumn('0_2', 'female', 'reports.columns.ageBand0_2'),
  ageBandColumn('3_5', 'male', 'reports.columns.ageBand3_5'),
  ageBandColumn('3_5', 'female', 'reports.columns.ageBand3_5'),
  ageBandColumn('6_18', 'male', 'reports.columns.ageBand6_18'),
  ageBandColumn('6_18', 'female', 'reports.columns.ageBand6_18'),
  ageBandColumn('19_60', 'male', 'reports.columns.ageBand19_60'),
  ageBandColumn('19_60', 'female', 'reports.columns.ageBand19_60'),
  ageBandColumn('60_plus', 'male', 'reports.columns.ageBand60Plus'),
  ageBandColumn('60_plus', 'female', 'reports.columns.ageBand60Plus'),
  {
    key: 'has_disability',
    labelKey: 'reports.columns.hasDisability',
    category: 'health',
    resolve: (ctx) => flag01(ctx.hasDisability),
  },
  {
    key: 'has_chronic_disease',
    labelKey: 'reports.columns.hasChronicDisease',
    category: 'health',
    resolve: (ctx) => flag01(ctx.hasChronicDisease),
  },
  {
    key: 'pregnant_or_breastfeeding',
    labelKey: 'reports.columns.pregnantOrBreastfeeding',
    category: 'health',
    resolve: (ctx) => flag01(ctx.hasPregnantOrBreastfeeding),
  },
  {
    key: 'woman_headed',
    labelKey: 'reports.columns.womanHeaded',
    category: 'health',
    resolve: (ctx) => flag01(ctx.isWomanHeaded),
  },
  {
    key: 'head_occupation',
    labelKey: 'reports.columns.headOccupation',
    category: 'identity',
    resolve: (ctx) => ctx.head?.occupation?.trim() || '',
  },
  {
    key: 'age_0_6',
    labelKey: 'reports.columns.age0to6',
    category: 'counts',
    resolve: (ctx) => countByAge(ctx.members, (age) => age <= 6),
  },
  {
    key: 'age_6_12',
    labelKey: 'reports.columns.age6to12',
    category: 'counts',
    resolve: (ctx) => countByAge(ctx.members, (age) => age > 6 && age <= 12),
  },
  {
    key: 'age_12_18',
    labelKey: 'reports.columns.age12to18',
    category: 'counts',
    resolve: (ctx) => countByAge(ctx.members, (age) => age > 12 && age <= 18),
  },
  {
    key: 'age_over_18',
    labelKey: 'reports.columns.ageOver18',
    category: 'counts',
    resolve: (ctx) => countByAge(ctx.members, (age) => age > 18),
  },
  {
    key: 'elderly_count',
    labelKey: 'reports.columns.elderlyCount',
    category: 'counts',
    resolve: (ctx) => ctx.elderlyCount,
  },
  {
    key: 'original_residence',
    labelKey: 'reports.columns.originalResidence',
    category: 'location',
    resolve: (ctx) =>
      [ctx.cityName, ctx.family.originalAddressDetails?.trim()]
        .filter(Boolean)
        .join(' — '),
  },
  {
    key: 'current_governorate',
    labelKey: 'reports.columns.currentGovernorate',
    category: 'location',
    hidden: true,
    resolve: () => '',
  },
  {
    key: 'displacement_status',
    labelKey: 'reports.columns.displacementStatus',
    category: 'location',
    resolve: (ctx) => (isDisplacedFamily(ctx.family) ? 'نازح' : ''),
  },
  {
    key: 'housing_type',
    labelKey: 'reports.columns.housingType',
    category: 'location',
    hidden: true,
    resolve: () => '',
  },
  {
    key: 'housing_condition',
    labelKey: 'reports.columns.housingCondition',
    category: 'location',
    hidden: true,
    resolve: () => '',
  },
  {
    key: 'chronic_disease_count',
    labelKey: 'reports.columns.chronicDiseaseCount',
    category: 'health',
    resolve: (ctx) => ctx.chronicDiseaseCount,
  },
  {
    key: 'disability_count',
    labelKey: 'reports.columns.disabilityCount',
    category: 'health',
    resolve: (ctx) => ctx.disabilityCount,
  },
  {
    key: 'injury_count',
    labelKey: 'reports.columns.injuryCount',
    category: 'health',
    resolve: (ctx) => ctx.injuryCount,
  },
  {
    key: 'current_address',
    labelKey: 'reports.columns.currentAddress',
    category: 'location',
    resolve: (ctx) => {
      const parts = [ctx.camp?.name, ctx.section?.name].filter(Boolean)
      return parts.join(' — ')
    },
  },
  {
    key: 'original_address',
    labelKey: 'reports.columns.originalAddress',
    category: 'location',
    resolve: (ctx) => ctx.family.originalAddressDetails?.trim() || '',
  },
  {
    key: 'governorate',
    labelKey: 'reports.columns.governorate',
    category: 'location',
    resolve: (ctx) => ctx.governorate?.name ?? '',
  },
  {
    key: 'city',
    labelKey: 'reports.columns.city',
    category: 'location',
    resolve: (ctx) => ctx.cityName,
  },
  {
    key: 'camp_name',
    labelKey: 'reports.columns.campName',
    category: 'location',
    resolve: (ctx) => ctx.camp?.name ?? '',
  },
  {
    key: 'section_name',
    labelKey: 'reports.columns.sectionName',
    category: 'location',
    resolve: (ctx) => ctx.section?.name ?? '',
  },
  {
    key: 'shelter_manager',
    labelKey: 'reports.columns.shelterManager',
    category: 'location',
    resolve: (ctx) => ctx.camp?.managerName?.trim() || '',
  },
  {
    key: 'center_phone',
    labelKey: 'reports.columns.centerPhone',
    category: 'location',
    resolve: (ctx) => ctx.camp?.phone?.trim() || '',
  },
  {
    key: 'center_alternate_phone',
    labelKey: 'reports.columns.centerAlternatePhone',
    category: 'location',
    resolve: (ctx) => ctx.camp?.alternatePhone?.trim() || '',
  },
  {
    key: 'shelter_address',
    labelKey: 'reports.columns.shelterAddress',
    category: 'location',
    resolve: (ctx) => ctx.camp?.addressDetails?.trim() || '',
  },
  {
    key: 'gps',
    labelKey: 'reports.columns.gps',
    category: 'location',
    resolve: (ctx) => {
      const lat = ctx.camp?.latitude
      const lng = ctx.camp?.longitude
      if (lat == null || lng == null) return ''
      return `${lat}, ${lng}`
    },
  },
  {
    key: 'family_notes',
    labelKey: 'reports.columns.familyNotes',
    category: 'other',
    resolve: (ctx) => ctx.family.notes?.trim() || '',
  },
]

const catalogByKey = new Map(
  FAMILY_COLUMN_CATALOG.map((column) => [column.key, column]),
)

export function getFamilyColumn(key: string): FamilyColumnDefinition | undefined {
  return catalogByKey.get(key)
}

export function listPickerColumns(): FamilyColumnDefinition[] {
  return FAMILY_COLUMN_CATALOG.filter((column) => !column.hidden)
}

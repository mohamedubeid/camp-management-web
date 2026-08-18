import {
  FAMILY_ROLE_OPTIONS,
  GENDER_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  personDisplayName,
} from '@/constants/demographics'
import { formatAgeFromBirthDate } from '@/features/families/schemas/household.schema'
import { i18n } from '@/lib/i18n'
import { formatDateOnly } from '@/lib/utils'
import type { Person } from '@/types/entities'

export type PersonColumnCategory =
  | 'identity'
  | 'household'
  | 'demographics'
  | 'health'
  | 'other'

export type TranslateFn = (
  key: string,
  options?: Record<string, unknown>,
) => string

export type PersonExportCellValue = string | number | boolean | null | undefined

export type PersonExportContext = {
  person: Person
  /** 1-based row index for export */
  rowIndex: number
  isHead: boolean
  headName: string
  headNationalId: string
  phone: string
  alternatePhone: string
  campName: string
  sectionName: string
  diseaseNames: string
  disabilityNames: string
  conditionNames: string
}

export type PersonColumnDefinition = {
  key: string
  labelKey: string
  category: PersonColumnCategory
  resolve: (ctx: PersonExportContext, t: TranslateFn) => PersonExportCellValue
}

function yesNo(t: TranslateFn, value: boolean) {
  return value ? t('common.yes') : t('common.no')
}

function genderLabel(t: TranslateFn, gender: Person['gender']) {
  const labelKey = GENDER_OPTIONS.find((option) => option.value === gender)
    ?.labelKey
  return labelKey ? t(labelKey) : gender
}

function maritalLabel(
  t: TranslateFn,
  status: Person['maritalStatus'],
) {
  if (!status) return ''
  const labelKey = MARITAL_STATUS_OPTIONS.find(
    (option) => option.value === status,
  )?.labelKey
  return labelKey ? t(labelKey) : status
}

function roleLabel(t: TranslateFn, role: Person['familyRole']) {
  const labelKey = FAMILY_ROLE_OPTIONS.find((option) => option.value === role)
    ?.labelKey
  return labelKey ? t(labelKey) : role
}

export const PERSON_COLUMN_CATALOG: PersonColumnDefinition[] = [
  {
    key: 'row_no',
    labelKey: 'people.columns.rowNo',
    category: 'identity',
    resolve: (ctx) => ctx.rowIndex,
  },
  {
    key: 'name',
    labelKey: 'people.columns.name',
    category: 'identity',
    resolve: (ctx) => personDisplayName(ctx.person),
  },
  {
    key: 'first_name',
    labelKey: 'people.fields.firstName',
    category: 'identity',
    resolve: (ctx) => ctx.person.firstName,
  },
  {
    key: 'father_name',
    labelKey: 'people.fields.fatherName',
    category: 'identity',
    resolve: (ctx) => ctx.person.fatherName,
  },
  {
    key: 'grandfather_name',
    labelKey: 'people.fields.grandfatherName',
    category: 'identity',
    resolve: (ctx) => ctx.person.grandfatherName?.trim() || '',
  },
  {
    key: 'last_name',
    labelKey: 'people.fields.lastName',
    category: 'identity',
    resolve: (ctx) => ctx.person.lastName,
  },
  {
    key: 'national_id',
    labelKey: 'people.columns.nationalId',
    category: 'identity',
    resolve: (ctx) => ctx.person.nationalId?.trim() || '',
  },
  {
    key: 'role',
    labelKey: 'people.columns.role',
    category: 'household',
    resolve: (ctx, t) => roleLabel(t, ctx.person.familyRole),
  },
  {
    key: 'is_head',
    labelKey: 'people.columns.head',
    category: 'household',
    resolve: (ctx, t) => yesNo(t, ctx.isHead),
  },
  {
    key: 'head_name',
    labelKey: 'people.columns.headName',
    category: 'household',
    resolve: (ctx) => ctx.headName,
  },
  {
    key: 'head_national_id',
    labelKey: 'people.columns.headNationalId',
    category: 'household',
    resolve: (ctx) => ctx.headNationalId,
  },
  {
    key: 'phone',
    labelKey: 'people.columns.phone',
    category: 'household',
    resolve: (ctx) => ctx.phone,
  },
  {
    key: 'alternate_phone',
    labelKey: 'people.columns.alternatePhone',
    category: 'household',
    resolve: (ctx) => ctx.alternatePhone,
  },
  {
    key: 'camp',
    labelKey: 'people.columns.camp',
    category: 'household',
    resolve: (ctx) => ctx.campName,
  },
  {
    key: 'section',
    labelKey: 'people.columns.section',
    category: 'household',
    resolve: (ctx) => ctx.sectionName,
  },
  {
    key: 'gender',
    labelKey: 'people.columns.gender',
    category: 'demographics',
    resolve: (ctx, t) => genderLabel(t, ctx.person.gender),
  },
  {
    key: 'birth_date',
    labelKey: 'people.columns.birthDate',
    category: 'demographics',
    resolve: (ctx) =>
      formatDateOnly(ctx.person.birthDate, i18n.language) || '',
  },
  {
    key: 'age',
    labelKey: 'people.columns.age',
    category: 'demographics',
    resolve: (ctx, t) =>
      formatAgeFromBirthDate(ctx.person.birthDate ?? undefined, t) || '',
  },
  {
    key: 'marital_status',
    labelKey: 'people.columns.maritalStatus',
    category: 'demographics',
    resolve: (ctx, t) => maritalLabel(t, ctx.person.maritalStatus),
  },
  {
    key: 'occupation',
    labelKey: 'people.columns.occupation',
    category: 'demographics',
    resolve: (ctx) => ctx.person.occupation?.trim() || '',
  },
  {
    key: 'student',
    labelKey: 'people.columns.student',
    category: 'demographics',
    resolve: (ctx, t) => yesNo(t, ctx.person.student),
  },
  {
    key: 'pregnant',
    labelKey: 'people.columns.pregnant',
    category: 'health',
    resolve: (ctx, t) => yesNo(t, ctx.person.isPregnant),
  },
  {
    key: 'pregnancy_month',
    labelKey: 'people.fields.pregnancyMonth',
    category: 'health',
    resolve: (ctx) => ctx.person.pregnancyMonth ?? '',
  },
  {
    key: 'breastfeeding',
    labelKey: 'people.columns.breastfeeding',
    category: 'health',
    resolve: (ctx, t) => yesNo(t, ctx.person.isBreastfeeding),
  },
  {
    key: 'deceased',
    labelKey: 'people.columns.deceased',
    category: 'health',
    resolve: (ctx, t) => yesNo(t, ctx.person.isDeceased),
  },
  {
    key: 'date_of_death',
    labelKey: 'people.fields.dateOfDeath',
    category: 'health',
    resolve: (ctx) =>
      formatDateOnly(ctx.person.dateOfDeath, i18n.language) || '',
  },
  {
    key: 'diseases',
    labelKey: 'people.columns.diseases',
    category: 'health',
    resolve: (ctx) => ctx.diseaseNames,
  },
  {
    key: 'disabilities',
    labelKey: 'people.columns.disabilities',
    category: 'health',
    resolve: (ctx) => ctx.disabilityNames,
  },
  {
    key: 'special_conditions',
    labelKey: 'people.columns.specialConditions',
    category: 'health',
    resolve: (ctx) => ctx.conditionNames,
  },
  {
    key: 'health_notes',
    labelKey: 'people.columns.healthNotes',
    category: 'health',
    resolve: (ctx) => ctx.person.healthNotes?.trim() || '',
  },
  {
    key: 'notes',
    labelKey: 'people.columns.notes',
    category: 'other',
    resolve: (ctx) => ctx.person.notes?.trim() || '',
  },
]

const catalogByKey = new Map(
  PERSON_COLUMN_CATALOG.map((column) => [column.key, column]),
)

export const PERSON_COLUMN_CATEGORY_ORDER: PersonColumnCategory[] = [
  'identity',
  'household',
  'demographics',
  'health',
  'other',
]

export const DEFAULT_PERSON_EXPORT_COLUMNS = [
  'row_no',
  'name',
  'national_id',
  'role',
  'is_head',
  'head_name',
  'head_national_id',
  'phone',
  'alternate_phone',
  'camp',
  'section',
  'gender',
  'birth_date',
  'age',
  'marital_status',
  'occupation',
  'student',
  'pregnant',
  'breastfeeding',
  'deceased',
  'diseases',
  'disabilities',
  'special_conditions',
] as const

export function getPersonColumn(
  key: string,
): PersonColumnDefinition | undefined {
  return catalogByKey.get(key)
}

export function listPersonPickerColumns(): PersonColumnDefinition[] {
  return PERSON_COLUMN_CATALOG
}

export function buildPersonExport(
  columnKeys: string[],
  contexts: PersonExportContext[],
  t: TranslateFn,
) {
  const columnDefs = columnKeys
    .map((key) => getPersonColumn(key))
    .filter((column): column is PersonColumnDefinition => Boolean(column))

  const headers = columnDefs.map((column) => ({
    key: column.key,
    label: t(column.labelKey),
  }))

  const rows = contexts.map((ctx, index) => {
    const withIndex: PersonExportContext = { ...ctx, rowIndex: index + 1 }
    const row: Record<string, PersonExportCellValue> = {}
    for (const column of columnDefs) {
      row[column.key] = column.resolve(withIndex, t)
    }
    return row
  })

  return { headers, rows }
}

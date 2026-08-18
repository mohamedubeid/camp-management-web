import type { ReportDefinition } from '@/features/reports/types/report-definition'

const STORAGE_KEY = 'camp-management.report-presets.v1'

/** Built-in BLDA nomination sheet column order (matches sample Excel). */
export const BLDA_COLUMN_KEYS = [
  'row_no',
  'head_name',
  'head_national_id',
  'head_gender',
  'head_marital_status',
  'phone',
  'alternate_phone',
  'wife_name',
  'wife_national_id',
  'second_wife_name',
  'second_wife_national_id',
  'family_size',
  'age_0_2_male',
  'age_0_2_female',
  'age_3_5_male',
  'age_3_5_female',
  'age_6_18_male',
  'age_6_18_female',
  'age_19_60_male',
  'age_19_60_female',
  'age_60_plus_male',
  'age_60_plus_female',
  'has_disability',
  'has_chronic_disease',
  'pregnant_or_breastfeeding',
  'woman_headed',
  'current_address',
  'original_address',
  'governorate',
  'camp_name',
  'shelter_manager',
  'center_phone',
  'center_alternate_phone',
  'shelter_address',
  'gps',
] as const

export const BLDA_PRESET_ID = 'builtin:blda'

export const MINISTRY_COLUMN_KEYS = [
  'row_no',
  'head_name',
  'head_national_id',
  'phone',
  'wife_name',
  'wife_national_id',
  'family_size',
  'head_marital_status',
  'head_occupation',
  'age_0_6',
  'age_6_12',
  'age_12_18',
  'age_over_18',
  'elderly_count',
  'original_residence',
  'governorate',
  'current_address',
  'current_governorate',
  'displacement_status',
  'housing_type',
  'housing_condition',
  'chronic_disease_count',
  'disability_count',
  'injury_count',
] as const

export const MINISTRY_PRESET_ID = 'builtin:ministry-inspection'

export function createBldaPreset(title = 'BLDA كشف ترشيحات'): ReportDefinition {
  return {
    id: BLDA_PRESET_ID,
    title,
    entity: 'families',
    columns: [...BLDA_COLUMN_KEYS],
    filters: [],
  }
}

export function createMinistryInspectionPreset(
  title = 'كشف تفتيش المخيمات',
): ReportDefinition {
  return {
    id: MINISTRY_PRESET_ID,
    title,
    entity: 'families',
    columns: [...MINISTRY_COLUMN_KEYS],
    filters: [],
  }
}

export function createBlankFamilyPreset(
  title = 'Custom family report',
): ReportDefinition {
  return {
    id: `user:${crypto.randomUUID()}`,
    title,
    entity: 'families',
    columns: [
      'row_no',
      'head_name',
      'head_national_id',
      'phone',
      'family_size',
      'camp_name',
      'section_name',
    ],
    filters: [],
  }
}

export function isBuiltinPresetId(id: string): boolean {
  return id.startsWith('builtin:')
}

function readUserPresets(): ReportDefinition[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isValidDefinition)
  } catch {
    return []
  }
}

function isValidDefinition(value: unknown): value is ReportDefinition {
  if (!value || typeof value !== 'object') return false
  const def = value as Partial<ReportDefinition>
  return (
    typeof def.id === 'string' &&
    typeof def.title === 'string' &&
    def.entity === 'families' &&
    Array.isArray(def.columns) &&
    Array.isArray(def.filters)
  )
}

function writeUserPresets(presets: ReportDefinition[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(presets))
}

export function listBuiltinReportPresets(): ReportDefinition[] {
  return [createBldaPreset(), createMinistryInspectionPreset()]
}

/** @deprecated Prefer listBuiltinReportPresets — custom user templates are no longer used. */
export function listReportPresets(): ReportDefinition[] {
  return listBuiltinReportPresets()
}

export function getReportPreset(id: string): ReportDefinition | undefined {
  return listReportPresets().find((preset) => preset.id === id)
}

export function saveReportPreset(definition: ReportDefinition): ReportDefinition {
  if (isBuiltinPresetId(definition.id)) {
    throw new Error('Built-in presets cannot be overwritten')
  }

  const presets = readUserPresets()
  const index = presets.findIndex((preset) => preset.id === definition.id)
  const next = { ...definition, entity: 'families' as const }
  if (index >= 0) {
    presets[index] = next
  } else {
    presets.push(next)
  }
  writeUserPresets(presets)
  return next
}

export function saveReportPresetAs(
  definition: Omit<ReportDefinition, 'id'> & { id?: string },
  title: string,
): ReportDefinition {
  const next: ReportDefinition = {
    ...definition,
    id: `user:${crypto.randomUUID()}`,
    title: title.trim() || definition.title,
    entity: 'families',
  }
  return saveReportPreset(next)
}

export function deleteReportPreset(id: string): void {
  if (isBuiltinPresetId(id)) {
    throw new Error('Built-in presets cannot be deleted')
  }
  writeUserPresets(readUserPresets().filter((preset) => preset.id !== id))
}

export function cloneDefinition(
  definition: ReportDefinition,
  overrides?: Partial<ReportDefinition>,
): ReportDefinition {
  return {
    ...definition,
    ...overrides,
    columns: [...(overrides?.columns ?? definition.columns)],
    filters: [...(overrides?.filters ?? definition.filters)],
    sort: overrides?.sort
      ? [...overrides.sort]
      : definition.sort
        ? [...definition.sort]
        : undefined,
  }
}

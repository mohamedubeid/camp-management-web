import type { Gender, MaritalStatus } from '@/types/entities'

export type FamilyFilter =
  | { field: 'campId'; value: string }
  | { field: 'sectionId'; value: string }
  | { field: 'governorateId'; value: string }
  | { field: 'cityId'; value: string }
  | { field: 'gender'; value: Gender | '' }
  | { field: 'maritalStatus'; value: MaritalStatus | '' }
  | { field: 'hasDisability'; value: boolean | null }
  | { field: 'hasChronicDisease'; value: boolean | null }
  | { field: 'hasPregnantOrBreastfeeding'; value: boolean | null }
  | { field: 'isWomanHeaded'; value: boolean | null }
  | { field: 'hasElderly'; value: boolean | null }
  | { field: 'hasChildren'; value: boolean | null }
  | { field: 'minFamilySize'; value: number | null }
  | { field: 'maxFamilySize'; value: number | null }
  | { field: 'minChildren'; value: number | null }
  | { field: 'minMales'; value: number | null }
  | { field: 'minFemales'; value: number | null }
  | { field: 'minAge'; value: number | null }
  | { field: 'maxAge'; value: number | null }
  | { field: 'minAgeMonths'; value: number | null }
  | { field: 'maxAgeMonths'; value: number | null }
  | { field: 'headName'; value: string }
  | { field: 'headNationalId'; value: string }

/** @deprecated Prefer FamilyFilter — alias kept for reports. */
export type ReportFilter = FamilyFilter

export type FamilyFiltersState = {
  campId: string
  sectionId: string
  governorateId: string
  cityId: string
  gender: '' | Gender
  maritalStatus: '' | MaritalStatus
  hasDisability: '' | 'yes' | 'no'
  hasChronicDisease: '' | 'yes' | 'no'
  hasPregnantOrBreastfeeding: '' | 'yes' | 'no'
  isWomanHeaded: '' | 'yes' | 'no'
  hasElderly: '' | 'yes' | 'no'
  hasChildren: '' | 'yes' | 'no'
  minFamilySize: string
  maxFamilySize: string
  minChildren: string
  minMales: string
  minFemales: string
  minAge: string
  maxAge: string
  minAgeMonths: string
  maxAgeMonths: string
  headName: string
  headNationalId: string
}

/** @deprecated Prefer FamilyFiltersState */
export type FamilyReportFiltersState = FamilyFiltersState

export const EMPTY_FAMILY_FILTERS: FamilyFiltersState = {
  campId: '',
  sectionId: '',
  governorateId: '',
  cityId: '',
  gender: '',
  maritalStatus: '',
  hasDisability: '',
  hasChronicDisease: '',
  hasPregnantOrBreastfeeding: '',
  isWomanHeaded: '',
  hasElderly: '',
  hasChildren: '',
  minFamilySize: '',
  maxFamilySize: '',
  minChildren: '',
  minMales: '',
  minFemales: '',
  minAge: '',
  maxAge: '',
  minAgeMonths: '',
  maxAgeMonths: '',
  headName: '',
  headNationalId: '',
}

/** @deprecated Prefer EMPTY_FAMILY_FILTERS */
export const EMPTY_FAMILY_REPORT_FILTERS = EMPTY_FAMILY_FILTERS

function pushNumberFilter(
  filters: FamilyFilter[],
  field:
    | 'minFamilySize'
    | 'maxFamilySize'
    | 'minChildren'
    | 'minMales'
    | 'minFemales'
    | 'minAge'
    | 'maxAge'
    | 'minAgeMonths'
    | 'maxAgeMonths',
  raw: string,
) {
  const trimmed = raw.trim()
  if (!trimmed) return
  const value = Number(trimmed)
  if (Number.isFinite(value)) {
    filters.push({ field, value })
  }
}

export function filtersStateToFamilyFilters(
  state: FamilyFiltersState,
): FamilyFilter[] {
  const filters: FamilyFilter[] = []

  if (state.campId) filters.push({ field: 'campId', value: state.campId })
  if (state.sectionId)
    filters.push({ field: 'sectionId', value: state.sectionId })
  if (state.governorateId)
    filters.push({ field: 'governorateId', value: state.governorateId })
  if (state.cityId) filters.push({ field: 'cityId', value: state.cityId })
  if (state.gender) filters.push({ field: 'gender', value: state.gender })
  if (state.maritalStatus)
    filters.push({ field: 'maritalStatus', value: state.maritalStatus })
  if (state.hasDisability === 'yes')
    filters.push({ field: 'hasDisability', value: true })
  if (state.hasDisability === 'no')
    filters.push({ field: 'hasDisability', value: false })
  if (state.hasChronicDisease === 'yes')
    filters.push({ field: 'hasChronicDisease', value: true })
  if (state.hasChronicDisease === 'no')
    filters.push({ field: 'hasChronicDisease', value: false })
  if (state.hasPregnantOrBreastfeeding === 'yes')
    filters.push({ field: 'hasPregnantOrBreastfeeding', value: true })
  if (state.hasPregnantOrBreastfeeding === 'no')
    filters.push({ field: 'hasPregnantOrBreastfeeding', value: false })
  if (state.isWomanHeaded === 'yes')
    filters.push({ field: 'isWomanHeaded', value: true })
  if (state.isWomanHeaded === 'no')
    filters.push({ field: 'isWomanHeaded', value: false })
  if (state.hasElderly === 'yes')
    filters.push({ field: 'hasElderly', value: true })
  if (state.hasElderly === 'no')
    filters.push({ field: 'hasElderly', value: false })
  if (state.hasChildren === 'yes')
    filters.push({ field: 'hasChildren', value: true })
  if (state.hasChildren === 'no')
    filters.push({ field: 'hasChildren', value: false })

  pushNumberFilter(filters, 'minFamilySize', state.minFamilySize)
  pushNumberFilter(filters, 'maxFamilySize', state.maxFamilySize)
  pushNumberFilter(filters, 'minChildren', state.minChildren)
  pushNumberFilter(filters, 'minMales', state.minMales)
  pushNumberFilter(filters, 'minFemales', state.minFemales)
  pushNumberFilter(filters, 'minAge', state.minAge)
  pushNumberFilter(filters, 'maxAge', state.maxAge)
  pushNumberFilter(filters, 'minAgeMonths', state.minAgeMonths)
  pushNumberFilter(filters, 'maxAgeMonths', state.maxAgeMonths)

  if (state.headName.trim())
    filters.push({ field: 'headName', value: state.headName })
  if (state.headNationalId.trim())
    filters.push({ field: 'headNationalId', value: state.headNationalId })

  return filters
}

/** @deprecated Prefer filtersStateToFamilyFilters */
export const filtersStateToReportFilters = filtersStateToFamilyFilters

export function familyFiltersToState(
  filters: FamilyFilter[],
): FamilyFiltersState {
  const state: FamilyFiltersState = { ...EMPTY_FAMILY_FILTERS }

  for (const filter of filters) {
    switch (filter.field) {
      case 'campId':
        state.campId = filter.value
        break
      case 'sectionId':
        state.sectionId = filter.value
        break
      case 'governorateId':
        state.governorateId = filter.value
        break
      case 'cityId':
        state.cityId = filter.value
        break
      case 'gender':
        state.gender = filter.value
        break
      case 'maritalStatus':
        state.maritalStatus = filter.value
        break
      case 'hasDisability':
        if (filter.value === true) state.hasDisability = 'yes'
        else if (filter.value === false) state.hasDisability = 'no'
        break
      case 'hasChronicDisease':
        if (filter.value === true) state.hasChronicDisease = 'yes'
        else if (filter.value === false) state.hasChronicDisease = 'no'
        break
      case 'hasPregnantOrBreastfeeding':
        if (filter.value === true) state.hasPregnantOrBreastfeeding = 'yes'
        else if (filter.value === false) state.hasPregnantOrBreastfeeding = 'no'
        break
      case 'isWomanHeaded':
        if (filter.value === true) state.isWomanHeaded = 'yes'
        else if (filter.value === false) state.isWomanHeaded = 'no'
        break
      case 'hasElderly':
        if (filter.value === true) state.hasElderly = 'yes'
        else if (filter.value === false) state.hasElderly = 'no'
        break
      case 'hasChildren':
        if (filter.value === true) state.hasChildren = 'yes'
        else if (filter.value === false) state.hasChildren = 'no'
        break
      case 'minFamilySize':
        if (filter.value != null) state.minFamilySize = String(filter.value)
        break
      case 'maxFamilySize':
        if (filter.value != null) state.maxFamilySize = String(filter.value)
        break
      case 'minChildren':
        if (filter.value != null) state.minChildren = String(filter.value)
        break
      case 'minMales':
        if (filter.value != null) state.minMales = String(filter.value)
        break
      case 'minFemales':
        if (filter.value != null) state.minFemales = String(filter.value)
        break
      case 'minAge':
        if (filter.value != null) state.minAge = String(filter.value)
        break
      case 'maxAge':
        if (filter.value != null) state.maxAge = String(filter.value)
        break
      case 'minAgeMonths':
        if (filter.value != null) state.minAgeMonths = String(filter.value)
        break
      case 'maxAgeMonths':
        if (filter.value != null) state.maxAgeMonths = String(filter.value)
        break
      case 'headName':
        state.headName = filter.value
        break
      case 'headNationalId':
        state.headNationalId = filter.value
        break
    }
  }

  return state
}

/** @deprecated Prefer familyFiltersToState */
export const reportFiltersToState = familyFiltersToState

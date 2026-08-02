import type { Gender, MaritalStatus } from '@/types/entities'

export type ReportEntity = 'families'

export type ReportCellValue = string | number | boolean | null | undefined

export type ReportFilterField =
  | 'campId'
  | 'sectionId'
  | 'governorateId'
  | 'gender'
  | 'maritalStatus'
  | 'hasDisability'
  | 'hasChronicDisease'
  | 'hasPregnantOrBreastfeeding'
  | 'isWomanHeaded'
  | 'minFamilySize'
  | 'maxFamilySize'
  | 'headName'
  | 'headNationalId'

export type ReportFilter =
  | { field: 'campId'; value: string }
  | { field: 'sectionId'; value: string }
  | { field: 'governorateId'; value: string }
  | { field: 'gender'; value: Gender | '' }
  | { field: 'maritalStatus'; value: MaritalStatus | '' }
  | { field: 'hasDisability'; value: boolean | null }
  | { field: 'hasChronicDisease'; value: boolean | null }
  | { field: 'hasPregnantOrBreastfeeding'; value: boolean | null }
  | { field: 'isWomanHeaded'; value: boolean | null }
  | { field: 'minFamilySize'; value: number | null }
  | { field: 'maxFamilySize'; value: number | null }
  | { field: 'headName'; value: string }
  | { field: 'headNationalId'; value: string }

export interface ReportSort {
  key: string
  dir: 'asc' | 'desc'
}

export interface ReportDefinition {
  id: string
  title: string
  entity: ReportEntity
  columns: string[]
  filters: ReportFilter[]
  sort?: ReportSort[]
}

/** Header cell used by preview + Excel (supports optional group for two-row headers). */
export interface ReportHeader {
  key: string
  label: string
  /** Shared parent label for grouped columns (e.g. age band). */
  groupLabel?: string
}

export interface ReportResult {
  headers: ReportHeader[]
  rows: Record<string, ReportCellValue>[]
}

export type FamilyReportFiltersState = {
  campId: string
  sectionId: string
  governorateId: string
  gender: '' | Gender
  maritalStatus: '' | MaritalStatus
  hasDisability: '' | 'yes' | 'no'
  hasChronicDisease: '' | 'yes' | 'no'
  hasPregnantOrBreastfeeding: '' | 'yes' | 'no'
  isWomanHeaded: '' | 'yes' | 'no'
  minFamilySize: string
  maxFamilySize: string
  headName: string
  headNationalId: string
}

export const EMPTY_FAMILY_REPORT_FILTERS: FamilyReportFiltersState = {
  campId: '',
  sectionId: '',
  governorateId: '',
  gender: '',
  maritalStatus: '',
  hasDisability: '',
  hasChronicDisease: '',
  hasPregnantOrBreastfeeding: '',
  isWomanHeaded: '',
  minFamilySize: '',
  maxFamilySize: '',
  headName: '',
  headNationalId: '',
}

export function filtersStateToReportFilters(
  state: FamilyReportFiltersState,
): ReportFilter[] {
  const filters: ReportFilter[] = []

  if (state.campId) filters.push({ field: 'campId', value: state.campId })
  if (state.sectionId)
    filters.push({ field: 'sectionId', value: state.sectionId })
  if (state.governorateId)
    filters.push({ field: 'governorateId', value: state.governorateId })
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

  const minSize = state.minFamilySize.trim()
    ? Number(state.minFamilySize)
    : null
  if (minSize != null && Number.isFinite(minSize)) {
    filters.push({ field: 'minFamilySize', value: minSize })
  }
  const maxSize = state.maxFamilySize.trim()
    ? Number(state.maxFamilySize)
    : null
  if (maxSize != null && Number.isFinite(maxSize)) {
    filters.push({ field: 'maxFamilySize', value: maxSize })
  }

  if (state.headName.trim())
    filters.push({ field: 'headName', value: state.headName })
  if (state.headNationalId.trim())
    filters.push({ field: 'headNationalId', value: state.headNationalId })

  return filters
}

export function reportFiltersToState(
  filters: ReportFilter[],
): FamilyReportFiltersState {
  const state: FamilyReportFiltersState = { ...EMPTY_FAMILY_REPORT_FILTERS }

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
      case 'minFamilySize':
        if (filter.value != null) state.minFamilySize = String(filter.value)
        break
      case 'maxFamilySize':
        if (filter.value != null) state.maxFamilySize = String(filter.value)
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

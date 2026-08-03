import type { FamilyFilter } from '@/features/family-query/types'

export type ReportEntity = 'families'

export type ReportCellValue = string | number | boolean | null | undefined

export type {
  FamilyFilter as ReportFilter,
  FamilyFiltersState as FamilyReportFiltersState,
} from '@/features/family-query/types'

export {
  EMPTY_FAMILY_FILTERS as EMPTY_FAMILY_REPORT_FILTERS,
  filtersStateToFamilyFilters as filtersStateToReportFilters,
  familyFiltersToState as reportFiltersToState,
} from '@/features/family-query/types'

export interface ReportSort {
  key: string
  dir: 'asc' | 'desc'
}

export interface ReportDefinition {
  id: string
  title: string
  entity: ReportEntity
  columns: string[]
  filters: FamilyFilter[]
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

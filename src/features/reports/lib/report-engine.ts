import {
  getFamilyColumn,
  type FamilyReportContext,
  type TranslateFn,
} from '@/features/reports/lib/family-column-catalog'
import { matchesFamilyFilters } from '@/features/family-query/match-engine'
import type {
  ReportDefinition,
  ReportHeader,
  ReportResult,
  ReportCellValue,
} from '@/features/reports/types/report-definition'

export { matchesFamilyFilters } from '@/features/family-query/match-engine'

function compareCellValues(
  a: ReportCellValue,
  b: ReportCellValue,
  dir: 'asc' | 'desc',
): number {
  const emptyA = a === null || a === undefined || a === ''
  const emptyB = b === null || b === undefined || b === ''
  if (emptyA && emptyB) return 0
  if (emptyA) return 1
  if (emptyB) return -1

  let result: number
  if (typeof a === 'number' && typeof b === 'number') {
    result = a - b
  } else if (typeof a === 'boolean' && typeof b === 'boolean') {
    result = Number(a) - Number(b)
  } else {
    result = String(a).localeCompare(String(b), undefined, {
      numeric: true,
      sensitivity: 'base',
    })
  }
  return dir === 'desc' ? -result : result
}

/**
 * Applies filters, projects selected columns, sorts, and assigns row numbers.
 */
export function runFamilyReport(
  definition: Pick<ReportDefinition, 'columns' | 'filters' | 'sort'>,
  contexts: FamilyReportContext[],
  t: TranslateFn,
): ReportResult {
  const columnDefs = definition.columns
    .map((key) => getFamilyColumn(key))
    .filter((column): column is NonNullable<typeof column> => Boolean(column))

  const headers: ReportHeader[] = columnDefs.map((column) => ({
    key: column.key,
    label: t(column.labelKey),
    groupLabel: column.groupLabelKey ? t(column.groupLabelKey) : undefined,
  }))

  let filtered = contexts.filter((ctx) =>
    matchesFamilyFilters(ctx, definition.filters),
  )

  const sorts = definition.sort ?? []
  if (sorts.length > 0) {
    filtered = [...filtered].sort((left, right) => {
      for (const sort of sorts) {
        const column = getFamilyColumn(sort.key)
        if (!column) continue
        const cmp = compareCellValues(
          column.resolve(left, t),
          column.resolve(right, t),
          sort.dir,
        )
        if (cmp !== 0) return cmp
      }
      return 0
    })
  }

  const rows = filtered.map((ctx, index) => {
    const withIndex: FamilyReportContext = { ...ctx, rowIndex: index + 1 }
    const row: Record<string, ReportCellValue> = {}
    for (const column of columnDefs) {
      row[column.key] = column.resolve(withIndex, t)
    }
    return row
  })

  return { headers, rows }
}

import {
  getFamilyColumn,
  type FamilyReportContext,
  type TranslateFn,
} from '@/features/reports/lib/family-column-catalog'
import type {
  ReportDefinition,
  ReportFilter,
  ReportHeader,
  ReportResult,
  ReportCellValue,
} from '@/features/reports/types/report-definition'

function includesText(value: string | null | undefined, query: string) {
  if (!query.trim()) return true
  return (value ?? '').toLowerCase().includes(query.trim().toLowerCase())
}

export function matchesFamilyFilters(
  ctx: FamilyReportContext,
  filters: ReportFilter[],
): boolean {
  for (const filter of filters) {
    switch (filter.field) {
      case 'campId':
        if (filter.value && ctx.camp?.id !== filter.value) return false
        break
      case 'sectionId':
        if (filter.value && ctx.family.sectionId !== filter.value) return false
        break
      case 'governorateId':
        if (
          filter.value &&
          ctx.family.originalGovernorateId !== filter.value
        ) {
          return false
        }
        break
      case 'gender':
        if (filter.value && ctx.head?.gender !== filter.value) return false
        break
      case 'maritalStatus':
        if (filter.value && ctx.head?.maritalStatus !== filter.value) {
          return false
        }
        break
      case 'hasDisability':
        if (filter.value != null && ctx.hasDisability !== filter.value) {
          return false
        }
        break
      case 'hasChronicDisease':
        if (filter.value != null && ctx.hasChronicDisease !== filter.value) {
          return false
        }
        break
      case 'hasPregnantOrBreastfeeding':
        if (
          filter.value != null &&
          ctx.hasPregnantOrBreastfeeding !== filter.value
        ) {
          return false
        }
        break
      case 'isWomanHeaded':
        if (filter.value != null && ctx.isWomanHeaded !== filter.value) {
          return false
        }
        break
      case 'minFamilySize':
        if (filter.value != null && ctx.familySize < filter.value) return false
        break
      case 'maxFamilySize':
        if (filter.value != null && ctx.familySize > filter.value) return false
        break
      case 'headName': {
        const name = ctx.head
          ? [
              ctx.head.firstName,
              ctx.head.fatherName,
              ctx.head.grandfatherName,
              ctx.head.lastName,
            ]
              .filter(Boolean)
              .join(' ')
          : ''
        if (!includesText(name, filter.value)) return false
        break
      }
      case 'headNationalId':
        if (!includesText(ctx.head?.nationalId, filter.value)) return false
        break
    }
  }
  return true
}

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

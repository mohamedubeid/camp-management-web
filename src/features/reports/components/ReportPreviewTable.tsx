import { useTranslation } from 'react-i18next'

import type {
  ReportCellValue,
  ReportHeader,
} from '@/features/reports/types/report-definition'
import { cn } from '@/lib/utils'

type ReportPreviewTableProps = {
  headers: ReportHeader[]
  rows: Record<string, ReportCellValue>[]
  isLoading?: boolean
}

function formatCell(value: ReportCellValue): string {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'boolean') return value ? '1' : '0'
  return String(value)
}

export function ReportPreviewTable({
  headers,
  rows,
  isLoading = false,
}: ReportPreviewTableProps) {
  const { t } = useTranslation()
  const hasGroups = headers.some((header) => Boolean(header.groupLabel))

  if (isLoading) {
    return (
      <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
    )
  }

  if (headers.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {t('reports.noColumnsSelected')}
      </p>
    )
  }

  if (rows.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">{t('reports.emptyPreview')}</p>
    )
  }

  return (
    <div className="-mx-1 overflow-x-auto rounded-lg border border-border sm:mx-0">
      <table className="min-w-full border-collapse text-start text-sm">
        <thead className="bg-muted/50">
          {hasGroups ? (
            <>
              <tr>
                {headers.map((header, index) => {
                  if (
                    header.groupLabel &&
                    index > 0 &&
                    headers[index - 1]?.groupLabel === header.groupLabel
                  ) {
                    return null
                  }
                  if (header.groupLabel) {
                    let span = 1
                    while (
                      index + span < headers.length &&
                      headers[index + span]?.groupLabel === header.groupLabel
                    ) {
                      span += 1
                    }
                    return (
                      <th
                        key={`g-${header.key}`}
                        colSpan={span}
                        className="border-b border-border px-2 py-2 text-center text-xs font-semibold whitespace-nowrap"
                      >
                        {header.groupLabel}
                      </th>
                    )
                  }
                  return (
                    <th
                      key={`g-${header.key}`}
                      rowSpan={2}
                      className="border-b border-border px-2 py-2 text-xs font-semibold whitespace-nowrap"
                    >
                      {header.label}
                    </th>
                  )
                })}
              </tr>
              <tr>
                {headers.map((header) =>
                  header.groupLabel ? (
                    <th
                      key={`s-${header.key}`}
                      className="border-b border-border px-2 py-1.5 text-center text-xs font-medium whitespace-nowrap"
                    >
                      {header.label}
                    </th>
                  ) : null,
                )}
              </tr>
            </>
          ) : (
            <tr>
              {headers.map((header) => (
                <th
                  key={header.key}
                  className="border-b border-border px-2 py-2 text-xs font-semibold whitespace-nowrap"
                >
                  {header.label}
                </th>
              ))}
            </tr>
          )}
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr
              key={rowIndex}
              className={cn(
                'border-b border-border/60',
                rowIndex % 2 === 1 && 'bg-muted/20',
              )}
            >
              {headers.map((header) => (
                <td
                  key={header.key}
                  className="px-2 py-1.5 whitespace-nowrap text-muted-foreground"
                >
                  {formatCell(row[header.key])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

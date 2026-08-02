import * as XLSX from 'xlsx'

export interface ExportColumn {
  header: string
  /** Key used in each row object */
  key: string
}

export interface GroupedExportHeader {
  key: string
  label: string
  /** Parent group label; consecutive same labels are merged in row 1 */
  groupLabel?: string
}

/**
 * Builds an .xlsx from plain row objects and triggers a browser download.
 */
export function exportRowsToXlsx(
  rows: Record<string, string | number | boolean | null | undefined>[],
  columns: ExportColumn[],
  fileName: string,
) {
  const sheetRows = rows.map((row) => {
    const out: Record<string, string | number | boolean> = {}
    for (const column of columns) {
      const value = row[column.key]
      out[column.header] =
        value === null || value === undefined || value === ''
          ? ''
          : (value as string | number | boolean)
    }
    return out
  })

  const worksheet = XLSX.utils.json_to_sheet(sheetRows, {
    header: columns.map((column) => column.header),
  })
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1')

  const safeName = fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`
  XLSX.writeFile(workbook, safeName)
}

/**
 * Two-row header export with merged group labels (BLDA-style age bands).
 * Ungrouped columns span both header rows; grouped siblings share a parent cell.
 */
export function exportGroupedRowsToXlsx(
  rows: Record<string, string | number | boolean | null | undefined>[],
  headers: GroupedExportHeader[],
  fileName: string,
  sheetName = 'Sheet1',
) {
  if (headers.length === 0) {
    exportRowsToXlsx(rows, [], fileName)
    return
  }

  const hasGroups = headers.some((header) => Boolean(header.groupLabel))
  if (!hasGroups) {
    exportRowsToXlsx(
      rows,
      headers.map((header) => ({ key: header.key, header: header.label })),
      fileName,
    )
    return
  }

  const topRow: (string | number)[] = []
  const subRow: (string | number)[] = []
  const merges: XLSX.Range[] = []

  let col = 0
  while (col < headers.length) {
    const header = headers[col]!
    const group = header.groupLabel

    if (!group) {
      topRow[col] = header.label
      subRow[col] = ''
      merges.push({
        s: { r: 0, c: col },
        e: { r: 1, c: col },
      })
      col += 1
      continue
    }

    let end = col
    while (
      end + 1 < headers.length &&
      headers[end + 1]?.groupLabel === group
    ) {
      end += 1
    }

    topRow[col] = group
    for (let i = col + 1; i <= end; i += 1) {
      topRow[i] = ''
    }
    for (let i = col; i <= end; i += 1) {
      subRow[i] = headers[i]!.label
    }
    if (end > col) {
      merges.push({
        s: { r: 0, c: col },
        e: { r: 0, c: end },
      })
    }
    col = end + 1
  }

  const dataRows = rows.map((row) =>
    headers.map((header) => {
      const value = row[header.key]
      if (value === null || value === undefined || value === '') return ''
      return value as string | number | boolean
    }),
  )

  const aoa: (string | number | boolean)[][] = [topRow, subRow, ...dataRows]
  const worksheet = XLSX.utils.aoa_to_sheet(aoa)
  worksheet['!merges'] = merges

  const workbook = XLSX.utils.book_new()
  const safeSheet = sheetName.slice(0, 31) || 'Sheet1'
  XLSX.utils.book_append_sheet(workbook, worksheet, safeSheet)

  const safeName = fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`
  XLSX.writeFile(workbook, safeName)
}

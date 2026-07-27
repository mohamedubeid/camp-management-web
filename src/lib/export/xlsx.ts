import * as XLSX from 'xlsx'

export interface ExportColumn {
  header: string
  /** Key used in each row object */
  key: string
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

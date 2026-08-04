import JSZip from 'jszip'

import { BLDA_COLUMN_KEYS } from '@/features/reports/lib/report-presets'
import type { ReportCellValue } from '@/features/reports/types/report-definition'

/** Served from `public/templates/` — official BLDA nomination sheet layout. */
export const BLDA_TEMPLATE_URL = '/templates/blda-nominations.xlsx'

/** First data row in the template (1-based). Rows 1–2 are headers. */
const DATA_START_ROW = 3

/** Column L — keep the template SUM formula; do not overwrite. */
const FAMILY_SIZE_COL = BLDA_COLUMN_KEYS.indexOf('family_size') + 1

const SHEET_PATH = 'xl/worksheets/sheet1.xml'
const SHARED_STRINGS_PATH = 'xl/sharedStrings.xml'

function colLetter(col: number): string {
  let n = col
  let out = ''
  while (n > 0) {
    const rem = (n - 1) % 26
    out = String.fromCharCode(65 + rem) + out
    n = Math.floor((n - 1) / 26)
  }
  return out
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function downloadWorkbookBuffer(buffer: ArrayBuffer, fileName: string) {
  const safeName = fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = safeName
  anchor.click()
  URL.revokeObjectURL(url)
}

/** Appends a shared string and returns its index. */
function appendSharedString(
  sstXml: string,
  text: string,
): { xml: string; index: number } {
  const uniqueMatch = sstXml.match(/uniqueCount="(\d+)"/)
  const countMatch = sstXml.match(/\bcount="(\d+)"/)
  const index = uniqueMatch ? Number(uniqueMatch[1]) : 0
  const count = countMatch ? Number(countMatch[1]) : index

  const preserve = /^\s|\s$|\n|\r|\t/.test(text)
    ? ' xml:space="preserve"'
    : ''
  const si = `<si><t${preserve}>${escapeXml(text)}</t></si>`

  let next = sstXml.replace(/uniqueCount="\d+"/, `uniqueCount="${index + 1}"`)
  if (countMatch) {
    next = next.replace(/\bcount="\d+"/, `count="${count + 1}"`)
  }
  if (!next.includes('</sst>')) {
    throw new Error('Invalid sharedStrings.xml in BLDA template')
  }
  next = next.replace('</sst>', `${si}</sst>`)
  return { xml: next, index }
}

function extractCellStyle(rowXml: string, ref: string): string | undefined {
  const re = new RegExp(`<c r="${ref}"([^>]*)`)
  const match = rowXml.match(re)
  if (!match) return undefined
  return match[1]?.match(/\bs="(\d+)"/)?.[1]
}

function extractCellXml(rowXml: string, ref: string): string | undefined {
  const re = new RegExp(
    `<c r="${ref}"[^>]*/>|<c r="${ref}"[^>]*>[\\s\\S]*?</c>`,
  )
  return rowXml.match(re)?.[0]
}

function buildValueCell(
  ref: string,
  style: string | undefined,
  value: ReportCellValue,
  addString: (text: string) => number,
): string {
  const sAttr = style !== undefined ? ` s="${style}"` : ''
  if (value === null || value === undefined || value === '') {
    return `<c r="${ref}"${sAttr}/>`
  }
  if (typeof value === 'number') {
    return `<c r="${ref}"${sAttr}><v>${value}</v></c>`
  }
  if (typeof value === 'boolean') {
    return `<c r="${ref}"${sAttr} t="b"><v>${value ? 1 : 0}</v></c>`
  }
  const index = addString(String(value))
  return `<c r="${ref}"${sAttr} t="s"><v>${index}</v></c>`
}

function rebuildDataRow(
  templateRowXml: string,
  rowNumber: number,
  data: Record<string, ReportCellValue> | null,
  addString: (text: string) => number,
): string {
  const openMatch = templateRowXml.match(/^<row[^>]*>/)
  if (!openMatch) {
    throw new Error(`Could not parse template row ${rowNumber}`)
  }

  const cells: string[] = []
  for (let col = 1; col <= BLDA_COLUMN_KEYS.length; col += 1) {
    const ref = `${colLetter(col)}${rowNumber}`
    const style = extractCellStyle(templateRowXml, ref)

    // Never rewrite formula cells — shared formulas / calcChain stay valid.
    if (col === FAMILY_SIZE_COL) {
      const formulaCell = extractCellXml(templateRowXml, ref)
      if (formulaCell) {
        cells.push(formulaCell)
        continue
      }
    }

    if (!data) {
      cells.push(`<c r="${ref}"${style !== undefined ? ` s="${style}"` : ''}/>`)
      continue
    }

    const key = BLDA_COLUMN_KEYS[col - 1]!
    cells.push(buildValueCell(ref, style, data[key], addString))
  }

  return `${openMatch[0]}${cells.join('')}</row>`
}

function replaceSheetRows(
  sheetXml: string,
  rows: Record<string, ReportCellValue>[],
  addString: (text: string) => number,
): string {
  const rowRe = /<row r="(\d+)"[^>]*>[\s\S]*?<\/row>/g
  const templateRows = new Map<number, string>()
  for (const match of sheetXml.matchAll(rowRe)) {
    const rowNum = Number(match[1])
    if (rowNum >= DATA_START_ROW) {
      templateRows.set(rowNum, match[0])
    }
  }

  if (templateRows.size === 0) {
    throw new Error('BLDA template has no data rows')
  }

  const maxTemplateRow = Math.max(...templateRows.keys())
  if (rows.length > maxTemplateRow - DATA_START_ROW + 1) {
    throw new Error(
      `BLDA template supports at most ${maxTemplateRow - DATA_START_ROW + 1} rows`,
    )
  }

  return sheetXml.replace(rowRe, (full, rowNumRaw: string) => {
    const rowNumber = Number(rowNumRaw)
    if (rowNumber < DATA_START_ROW) return full

    const templateRowXml = templateRows.get(rowNumber)
    if (!templateRowXml) return full

    const dataIndex = rowNumber - DATA_START_ROW
    if (dataIndex < rows.length) {
      return rebuildDataRow(
        templateRowXml,
        rowNumber,
        rows[dataIndex]!,
        addString,
      )
    }

    return rebuildDataRow(templateRowXml, rowNumber, null, addString)
  })
}

/**
 * Fills the official BLDA Excel template in-place (ZIP/XML), preserving
 * styles, merges, drawings, and formulas that a full rewrite would strip.
 */
export async function exportBldaFromTemplate(
  rows: Record<string, ReportCellValue>[],
  fileName: string,
  templateUrl = BLDA_TEMPLATE_URL,
): Promise<void> {
  const response = await fetch(templateUrl)
  if (!response.ok) {
    throw new Error(`Failed to load BLDA template (${response.status})`)
  }

  const templateBuffer = await response.arrayBuffer()
  const zip = await JSZip.loadAsync(templateBuffer)

  const sheetFile = zip.file(SHEET_PATH)
  const sstFile = zip.file(SHARED_STRINGS_PATH)
  if (!sheetFile || !sstFile) {
    throw new Error('BLDA template is missing sheet or shared strings')
  }

  let sstXml = await sstFile.async('string')
  const addString = (text: string) => {
    const result = appendSharedString(sstXml, text)
    sstXml = result.xml
    return result.index
  }

  const sheetXml = await sheetFile.async('string')
  const nextSheetXml = replaceSheetRows(sheetXml, rows, addString)

  zip.file(SHEET_PATH, nextSheetXml)
  zip.file(SHARED_STRINGS_PATH, sstXml)

  const buffer = await zip.generateAsync({
    type: 'arraybuffer',
    compression: 'DEFLATE',
  })
  downloadWorkbookBuffer(buffer, fileName)
}

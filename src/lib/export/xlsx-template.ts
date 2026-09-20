import JSZip from 'jszip'

import type { ReportCellValue } from '@/features/reports/types/report-definition'

const SHEET_PATH = 'xl/worksheets/sheet1.xml'
const SHARED_STRINGS_PATH = 'xl/sharedStrings.xml'
const WORKBOOK_PATH = 'xl/workbook.xml'
const WORKBOOK_RELS_PATH = 'xl/_rels/workbook.xml.rels'
const CONTENT_TYPES_PATH = '[Content_Types].xml'
const CALC_CHAIN_PATH = 'xl/calcChain.xml'

export type XlsxTemplateFillInput = {
  templateUrl: string
  fileName: string
  columnKeys: readonly string[]
  dataStartRow: number
  rows: Record<string, ReportCellValue>[]
  /** 1-based columns whose template cells (formulas) must be kept. */
  preserveColumns?: readonly number[]
  extraCells?: { ref: string; value: ReportCellValue }[]
  /** Skip fetch — used by tests / local verification. */
  templateBuffer?: ArrayBuffer
}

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

function colNumber(letters: string): number {
  let n = 0
  for (const ch of letters) {
    n = n * 26 + (ch.charCodeAt(0) - 64)
  }
  return n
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
    throw new Error('Invalid sharedStrings.xml in Excel template')
  }
  next = next.replace('</sst>', `${si}</sst>`)
  return { xml: next, index }
}

function extractCellStyle(cellXml: string): string | undefined {
  return cellXml.match(/\bs="(\d+)"/)?.[1]
}

/** Keep a formula cell, but replace its cached `<v>` so Excel shows the right number before recalc. */
function withCachedValue(
  cellXml: string,
  ref: string,
  value: ReportCellValue,
): string {
  const xml = cellXml.replace(/\br="[A-Z]+\d+"/, `r="${ref}"`)
  const cached =
    typeof value === 'number'
      ? value
      : typeof value === 'boolean'
        ? value
          ? 1
          : 0
        : null
  if (cached === null) return xml
  if (/<v>[\s\S]*?<\/v>/.test(xml)) {
    return xml.replace(/<v>[\s\S]*?<\/v>/, `<v>${cached}</v>`)
  }
  if (xml.includes('</c>')) {
    return xml.replace('</c>', `<v>${cached}</v></c>`)
  }
  return xml
}

function enableFullCalcOnLoad(workbookXml: string): string {
  if (/\bfullCalcOnLoad=/.test(workbookXml)) {
    return workbookXml.replace(/\bfullCalcOnLoad="[^"]*"/, 'fullCalcOnLoad="1"')
  }
  if (/<calcPr\b/.test(workbookXml)) {
    return workbookXml.replace(/<calcPr\b/, '<calcPr fullCalcOnLoad="1"')
  }
  return workbookXml.replace(
    '</workbook>',
    '<calcPr fullCalcOnLoad="1"/></workbook>',
  )
}

/**
 * Drop the cached formula chain. We overwrite template formulas with values,
 * and a stale calcChain.xml makes Excel show the "found a problem" repair dialog.
 */
async function stripCalcChain(zip: JSZip): Promise<void> {
  zip.remove(CALC_CHAIN_PATH)

  const typesFile = zip.file(CONTENT_TYPES_PATH)
  if (typesFile) {
    const xml = await typesFile.async('string')
    zip.file(
      CONTENT_TYPES_PATH,
      xml.replace(
        /<Override[^>]*PartName="\/xl\/calcChain\.xml"[^>]*\/>/g,
        '',
      ),
    )
  }

  const relsFile = zip.file(WORKBOOK_RELS_PATH)
  if (relsFile) {
    const xml = await relsFile.async('string')
    zip.file(
      WORKBOOK_RELS_PATH,
      xml.replace(/<Relationship[^>]*calcChain[^>]*\/>/g, ''),
    )
  }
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

function parseRowCells(
  rowXml: string,
): { letters: string; row: number; xml: string }[] {
  const cellRe =
    /<c r="([A-Z]+)(\d+)"[^>]*\/>|<c r="([A-Z]+)(\d+)"[^>]*>[\s\S]*?<\/c>/g
  const cells: { letters: string; row: number; xml: string }[] = []
  for (const match of rowXml.matchAll(cellRe)) {
    const letters = match[1] ?? match[3]
    const row = Number(match[2] ?? match[4])
    if (!letters || !row) continue
    cells.push({ letters, row, xml: match[0] })
  }
  return cells
}

function rebuildDataRow(
  templateRowXml: string,
  rowNumber: number,
  columnKeys: readonly string[],
  preserveColumns: Set<number>,
  data: Record<string, ReportCellValue> | null,
  addString: (text: string) => number,
): string {
  const openMatch = templateRowXml.match(/^<row[^>]*>/)
  if (!openMatch) {
    throw new Error(`Could not parse template row ${rowNumber}`)
  }

  const existing = parseRowCells(templateRowXml)
  const byCol = new Map(existing.map((cell) => [colNumber(cell.letters), cell]))
  const maxCol = Math.max(
    columnKeys.length,
    ...existing.map((cell) => colNumber(cell.letters)),
    0,
  )

  const cells: string[] = []
  for (let col = 1; col <= maxCol; col += 1) {
    const ref = `${colLetter(col)}${rowNumber}`
    const templateCell = byCol.get(col)

    if (preserveColumns.has(col)) {
      if (templateCell) {
        const key = columnKeys[col - 1]
        const value = data && key ? data[key] : null
        cells.push(withCachedValue(templateCell.xml, ref, value))
      }
      continue
    }

    if (col <= columnKeys.length) {
      const style = templateCell ? extractCellStyle(templateCell.xml) : undefined
      const key = columnKeys[col - 1]!
      const value = data ? data[key] : null
      cells.push(buildValueCell(ref, style, value, addString))
      continue
    }

    if (templateCell) cells.push(templateCell.xml)
  }

  return `${openMatch[0]}${cells.join('')}</row>`
}

function replaceSheetRows(
  sheetXml: string,
  columnKeys: readonly string[],
  preserveColumns: Set<number>,
  dataStartRow: number,
  rows: Record<string, ReportCellValue>[],
  addString: (text: string) => number,
): string {
  const rowRe = /<row r="(\d+)"[^>]*>[\s\S]*?<\/row>/g
  const templateRows = new Map<number, string>()
  for (const match of sheetXml.matchAll(rowRe)) {
    const rowNum = Number(match[1])
    if (rowNum >= dataStartRow) {
      templateRows.set(rowNum, match[0])
    }
  }

  if (templateRows.size === 0) {
    throw new Error('Excel template has no data rows')
  }

  const maxTemplateRow = Math.max(...templateRows.keys())
  const maxRows = maxTemplateRow - dataStartRow + 1
  if (rows.length > maxRows) {
    throw new Error(`Excel template supports at most ${maxRows} rows`)
  }

  return sheetXml.replace(rowRe, (full, rowNumRaw: string) => {
    const rowNumber = Number(rowNumRaw)
    if (rowNumber < dataStartRow) return full

    const templateRowXml = templateRows.get(rowNumber)
    if (!templateRowXml) return full

    const dataIndex = rowNumber - dataStartRow
    return rebuildDataRow(
      templateRowXml,
      rowNumber,
      columnKeys,
      preserveColumns,
      dataIndex < rows.length ? rows[dataIndex]! : null,
      addString,
    )
  })
}

function replaceSheetCell(
  sheetXml: string,
  ref: string,
  value: ReportCellValue,
  addString: (text: string) => number,
): string {
  const re = new RegExp(
    `<c r="${ref}"[^>]*/>|<c r="${ref}"[^>]*>[\\s\\S]*?</c>`,
  )
  const existing = sheetXml.match(re)?.[0]
  if (!existing) {
    throw new Error(`Excel template is missing cell ${ref}`)
  }
  const next = buildValueCell(ref, extractCellStyle(existing), value, addString)
  return sheetXml.replace(re, next)
}

async function loadTemplateZip(input: XlsxTemplateFillInput): Promise<JSZip> {
  if (input.templateBuffer) {
    return JSZip.loadAsync(input.templateBuffer)
  }

  const response = await fetch(input.templateUrl)
  if (!response.ok) {
    throw new Error(`Failed to load Excel template (${response.status})`)
  }
  return JSZip.loadAsync(await response.arrayBuffer())
}

/** Builds a filled workbook buffer without triggering a browser download. */
export async function buildFilledXlsxBuffer(
  input: XlsxTemplateFillInput,
): Promise<ArrayBuffer> {
  const zip = await loadTemplateZip(input)
  const sheetFile = zip.file(SHEET_PATH)
  const sstFile = zip.file(SHARED_STRINGS_PATH)
  if (!sheetFile || !sstFile) {
    throw new Error('Excel template is missing sheet or shared strings')
  }

  let sstXml = await sstFile.async('string')
  const addString = (text: string) => {
    const result = appendSharedString(sstXml, text)
    sstXml = result.xml
    return result.index
  }

  let sheetXml = await sheetFile.async('string')
  const preserveColumns = new Set(input.preserveColumns ?? [])

  for (const cell of input.extraCells ?? []) {
    if (cell.value === null || cell.value === undefined || cell.value === '') {
      continue
    }
    sheetXml = replaceSheetCell(sheetXml, cell.ref, cell.value, addString)
  }

  sheetXml = replaceSheetRows(
    sheetXml,
    input.columnKeys,
    preserveColumns,
    input.dataStartRow,
    input.rows,
    addString,
  )

  zip.file(SHEET_PATH, sheetXml)
  zip.file(SHARED_STRINGS_PATH, sstXml)

  const workbookFile = zip.file(WORKBOOK_PATH)
  if (workbookFile) {
    zip.file(
      WORKBOOK_PATH,
      enableFullCalcOnLoad(await workbookFile.async('string')),
    )
  }

  await stripCalcChain(zip)

  return zip.generateAsync({
    type: 'arraybuffer',
    compression: 'DEFLATE',
  })
}

/**
 * Fills an .xlsx template in-place (ZIP/XML), preserving styles, merges,
 * drawings, and formula cells that a full rewrite would strip.
 */
export async function fillXlsxTemplate(
  input: XlsxTemplateFillInput,
): Promise<void> {
  const buffer = await buildFilledXlsxBuffer(input)
  downloadWorkbookBuffer(buffer, input.fileName)
}

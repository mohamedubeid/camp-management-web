import type { FamilyReportContext } from '@/features/reports/lib/family-column-catalog'
import { MINISTRY_COLUMN_KEYS } from '@/features/reports/lib/report-presets'
import type { ReportCellValue } from '@/features/reports/types/report-definition'
import { fillXlsxTemplate } from '@/lib/export/xlsx-template'

/** Served from `public/templates/` — ministry camp inspection sheet. */
export const MINISTRY_TEMPLATE_URL =
  '/templates/ministry-inspection-of-the-camps.xlsx'

/** Rows 1–5 are titles / camp info / column headers. */
const DATA_START_ROW = 6

/** Column A is `ROW()-5` on some data rows — do not overwrite. */
const ROW_NUMBER_COL = 1

type MinistryHeaderValues = {
  campName: string
  campStatus: string
  managerName: string
  managerPhone: string
  campAddress: string
  gps: string
  familyCount: number
  peopleCount: number
}

function uniqueCamps(contexts: FamilyReportContext[]) {
  const byId = new Map<string, NonNullable<FamilyReportContext['camp']>>()
  for (const ctx of contexts) {
    if (ctx.camp) byId.set(ctx.camp.id, ctx.camp)
  }
  return [...byId.values()]
}

export function buildMinistryHeader(
  contexts: FamilyReportContext[],
): MinistryHeaderValues {
  const camps = uniqueCamps(contexts)
  const camp = camps.length === 1 ? camps[0]! : null
  const lat = camp?.latitude
  const lng = camp?.longitude

  return {
    campName:
      camp?.name ??
      camps
        .map((item) => item.name)
        .filter(Boolean)
        .join('، '),
    campStatus: camp ? (camp.isActive ? 'نشط' : 'غير نشط') : '',
    managerName: camp?.managerName?.trim() || '',
    managerPhone: camp?.phone?.trim() || camp?.alternatePhone?.trim() || '',
    campAddress: camp?.addressDetails?.trim() || '',
    gps: lat != null && lng != null ? `${lat}, ${lng}` : '',
    familyCount: contexts.length,
    peopleCount: contexts.reduce((sum, ctx) => sum + ctx.familySize, 0),
  }
}

/**
 * Fills the ministry inspection workbook: camp header (rows 2–3) plus
 * family rows starting at row 6 (max 500).
 */
export async function exportMinistryInspectionFromTemplate(
  rows: Record<string, ReportCellValue>[],
  contexts: FamilyReportContext[],
  fileName: string,
  templateUrl = MINISTRY_TEMPLATE_URL,
): Promise<void> {
  const header = buildMinistryHeader(contexts)

  await fillXlsxTemplate({
    templateUrl,
    fileName,
    columnKeys: MINISTRY_COLUMN_KEYS,
    dataStartRow: DATA_START_ROW,
    rows,
    preserveColumns: [ROW_NUMBER_COL],
    extraCells: [
      { ref: 'C2', value: header.campName },
      { ref: 'H2', value: header.campStatus },
      { ref: 'N2', value: header.managerName },
      { ref: 'U2', value: header.managerPhone },
      { ref: 'C3', value: header.campAddress },
      { ref: 'H3', value: header.gps },
      { ref: 'N3', value: header.familyCount },
      { ref: 'U3', value: header.peopleCount },
    ],
  })
}

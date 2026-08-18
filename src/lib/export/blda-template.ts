import { BLDA_COLUMN_KEYS } from '@/features/reports/lib/report-presets'
import type { ReportCellValue } from '@/features/reports/types/report-definition'
import { fillXlsxTemplate } from '@/lib/export/xlsx-template'

/** Served from `public/templates/` — official BLDA nomination sheet layout. */
export const BLDA_TEMPLATE_URL = '/templates/blda-nominations.xlsx'

/** First data row in the template (1-based). Rows 1–2 are headers. */
const DATA_START_ROW = 3

/** Column L — keep the template SUM formula; do not overwrite. */
const FAMILY_SIZE_COL = BLDA_COLUMN_KEYS.indexOf('family_size') + 1

/**
 * Fills the official BLDA Excel template in-place (ZIP/XML), preserving
 * styles, merges, drawings, and formulas that a full rewrite would strip.
 */
export async function exportBldaFromTemplate(
  rows: Record<string, ReportCellValue>[],
  fileName: string,
  templateUrl = BLDA_TEMPLATE_URL,
): Promise<void> {
  await fillXlsxTemplate({
    templateUrl,
    fileName,
    columnKeys: BLDA_COLUMN_KEYS,
    dataStartRow: DATA_START_ROW,
    rows,
    preserveColumns: [FAMILY_SIZE_COL],
  })
}

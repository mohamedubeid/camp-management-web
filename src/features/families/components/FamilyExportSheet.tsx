import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { ReportColumnPicker } from '@/features/reports/components/ReportColumnPicker'
import type { FamilyReportContext } from '@/features/reports/lib/family-column-catalog'
import { runFamilyReport } from '@/features/reports/lib/report-engine'
import { exportGroupedRowsToXlsx } from '@/lib/export/xlsx'
import { useUiStore } from '@/app/store/ui-store'

/** Default columns aligned with the families list (report catalog keys). */
export const DEFAULT_FAMILY_EXPORT_COLUMNS = [
  'row_no',
  'head_name',
  'head_national_id',
  'head_gender',
  'head_marital_status',
  'phone',
  'alternate_phone',
  'camp_name',
  'section_name',
  'governorate',
  'city',
  'family_size',
  'has_disability',
  'has_chronic_disease',
  'pregnant_or_breastfeeding',
  'woman_headed',
] as const

type FamilyExportSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Already-filtered family contexts (current list / filters). */
  contexts: FamilyReportContext[]
  fileName?: string
}

export function FamilyExportSheet({
  open,
  onOpenChange,
  contexts,
  fileName = 'families',
}: FamilyExportSheetProps) {
  const { t } = useTranslation()
  const locale = useUiStore((state) => state.locale)
  const [columnKeys, setColumnKeys] = useState<string[]>([
    ...DEFAULT_FAMILY_EXPORT_COLUMNS,
  ])

  useEffect(() => {
    if (open) {
      setColumnKeys([...DEFAULT_FAMILY_EXPORT_COLUMNS])
    }
  }, [open])

  function handleExport() {
    if (columnKeys.length === 0) {
      toast.error(t('reports.noColumnsSelected'))
      return
    }

    try {
      const result = runFamilyReport(
        { columns: columnKeys, filters: [] },
        contexts,
        t,
      )
      exportGroupedRowsToXlsx(
        result.rows,
        result.headers,
        fileName,
        t('reports.sheetName'),
      )
      toast.success(t('families.toastExported'))
      onOpenChange(false)
    } catch (error) {
      console.error(error)
      toast.error(t('families.toastExportFailed'))
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={locale === 'ar' ? 'left' : 'right'}
        className="flex w-full flex-col gap-0 overflow-hidden sm:max-w-lg"
      >
        <SheetHeader className="shrink-0 border-b border-border">
          <SheetTitle>{t('families.exportTitle')}</SheetTitle>
          <SheetDescription>{t('families.exportDescription')}</SheetDescription>
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          <ReportColumnPicker
            selectedKeys={columnKeys}
            onChange={setColumnKeys}
          />
        </div>

        <SheetFooter className="shrink-0 border-t border-border sm:flex-row">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            {t('common.cancel')}
          </Button>
          <Button
            type="button"
            disabled={columnKeys.length === 0 || contexts.length === 0}
            onClick={handleExport}
          >
            <Download data-icon="inline-start" />
            {t('families.exportConfirm', { count: contexts.length })}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

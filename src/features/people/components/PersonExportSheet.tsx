import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useUiStore } from '@/app/store/ui-store'
import { ExportColumnPicker } from '@/components/export/ExportColumnPicker'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  buildPersonExport,
  DEFAULT_PERSON_EXPORT_COLUMNS,
  listPersonPickerColumns,
  PERSON_COLUMN_CATEGORY_ORDER,
  type PersonExportContext,
} from '@/features/people/lib/person-column-catalog'
import { exportGroupedRowsToXlsx } from '@/lib/export/xlsx'

type PersonExportSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Rows to export (e.g. search-filtered list). */
  contexts: PersonExportContext[]
  fileName?: string
}

export function PersonExportSheet({
  open,
  onOpenChange,
  contexts,
  fileName = 'people',
}: PersonExportSheetProps) {
  const { t } = useTranslation()
  const locale = useUiStore((state) => state.locale)
  const [columnKeys, setColumnKeys] = useState<string[]>([
    ...DEFAULT_PERSON_EXPORT_COLUMNS,
  ])

  useEffect(() => {
    if (open) {
      setColumnKeys([...DEFAULT_PERSON_EXPORT_COLUMNS])
    }
  }, [open])

  function handleExport() {
    if (columnKeys.length === 0) {
      toast.error(t('reports.noColumnsSelected'))
      return
    }

    try {
      const result = buildPersonExport(columnKeys, contexts, t)
      exportGroupedRowsToXlsx(
        result.rows,
        result.headers,
        fileName,
        t('people.exportSheetName'),
      )
      toast.success(t('people.toastExported'))
      onOpenChange(false)
    } catch (error) {
      console.error(error)
      toast.error(t('people.toastExportFailed'))
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={locale === 'ar' ? 'left' : 'right'}
        className="flex w-full flex-col gap-0 overflow-hidden sm:max-w-lg"
      >
        <SheetHeader className="shrink-0 border-b border-border">
          <SheetTitle>{t('people.exportTitle')}</SheetTitle>
          <SheetDescription>{t('people.exportDescription')}</SheetDescription>
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          <ExportColumnPicker
            selectedKeys={columnKeys}
            onChange={setColumnKeys}
            columns={listPersonPickerColumns()}
            categoryOrder={PERSON_COLUMN_CATEGORY_ORDER}
            categoryLabel={(category) =>
              t(`people.exportCategories.${category}`)
            }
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
            {t('people.exportConfirm', { count: contexts.length })}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

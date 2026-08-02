import { ChevronDown, ChevronUp } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import {
  listPickerColumns,
  type FamilyColumnCategory,
} from '@/features/reports/lib/family-column-catalog'
import { cn } from '@/lib/utils'

const CATEGORY_ORDER: FamilyColumnCategory[] = [
  'identity',
  'spouse',
  'counts',
  'health',
  'location',
  'other',
]

type ReportColumnPickerProps = {
  selectedKeys: string[]
  onChange: (keys: string[]) => void
}

export function ReportColumnPicker({
  selectedKeys,
  onChange,
}: ReportColumnPickerProps) {
  const { t } = useTranslation()
  const catalog = listPickerColumns()
  const selectedSet = new Set(selectedKeys)

  function toggle(key: string, checked: boolean) {
    if (checked) {
      if (selectedSet.has(key)) return
      onChange([...selectedKeys, key])
      return
    }
    onChange(selectedKeys.filter((item) => item !== key))
  }

  function move(key: string, direction: -1 | 1) {
    const index = selectedKeys.indexOf(key)
    if (index < 0) return
    const next = index + direction
    if (next < 0 || next >= selectedKeys.length) return
    const copy = [...selectedKeys]
    const [item] = copy.splice(index, 1)
    copy.splice(next, 0, item!)
    onChange(copy)
  }

  function selectAll() {
    onChange(catalog.map((column) => column.key))
  }

  function selectNone() {
    onChange([])
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-foreground">
          {t('reports.columnsTitle')}
        </h2>
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" onClick={selectAll}>
            {t('reports.selectAllColumns')}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={selectNone}>
            {t('reports.clearColumns')}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="max-h-80 space-y-3 overflow-y-auto rounded-lg border border-border/70 bg-background p-3">
          {CATEGORY_ORDER.map((category) => {
            const columns = catalog.filter((column) => column.category === category)
            if (columns.length === 0) return null
            return (
              <div key={category} className="space-y-1.5">
                <p className="text-xs font-medium text-muted-foreground">
                  {t(`reports.categories.${category}`)}
                </p>
                <ul className="space-y-1">
                  {columns.map((column) => {
                    const checked = selectedSet.has(column.key)
                    const label = column.groupLabelKey
                      ? `${t(column.groupLabelKey)} — ${t(column.labelKey)}`
                      : t(column.labelKey)
                    return (
                      <li key={column.key}>
                        <label className="flex cursor-pointer items-start gap-2 rounded-md px-1.5 py-1 text-sm hover:bg-muted/60">
                          <input
                            type="checkbox"
                            className="mt-0.5 size-3.5 accent-primary"
                            checked={checked}
                            onChange={(event) =>
                              toggle(column.key, event.target.checked)
                            }
                          />
                          <span className="leading-snug">{label}</span>
                        </label>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )
          })}
        </div>

        <div className="max-h-80 space-y-2 overflow-y-auto rounded-lg border border-border/70 bg-muted/20 p-3">
          <p className="text-xs font-medium text-muted-foreground">
            {t('reports.columnOrder')}
          </p>
          {selectedKeys.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t('reports.noColumnsSelected')}
            </p>
          ) : (
            <ul className="space-y-1">
              {selectedKeys.map((key, index) => {
                const column = catalog.find((item) => item.key === key)
                const label = column
                  ? column.groupLabelKey
                    ? `${t(column.groupLabelKey)} — ${t(column.labelKey)}`
                    : t(column.labelKey)
                  : key
                return (
                  <li
                    key={key}
                    className={cn(
                      'flex items-center gap-1 rounded-md border border-border/60 bg-background px-2 py-1',
                    )}
                  >
                    <span className="min-w-0 flex-1 truncate text-sm">{label}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-7"
                      disabled={index === 0}
                      onClick={() => move(key, -1)}
                      aria-label={t('reports.moveUp')}
                    >
                      <ChevronUp className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-7"
                      disabled={index === selectedKeys.length - 1}
                      onClick={() => move(key, 1)}
                      aria-label={t('reports.moveDown')}
                    >
                      <ChevronDown className="size-3.5" />
                    </Button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}

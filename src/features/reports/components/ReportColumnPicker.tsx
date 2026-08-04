import { useTranslation } from 'react-i18next'

import { ExportColumnPicker } from '@/components/export/ExportColumnPicker'
import {
  listPickerColumns,
  type FamilyColumnCategory,
} from '@/features/reports/lib/family-column-catalog'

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

  return (
    <ExportColumnPicker
      selectedKeys={selectedKeys}
      onChange={onChange}
      columns={listPickerColumns()}
      categoryOrder={CATEGORY_ORDER}
      categoryLabel={(category) => t(`reports.categories.${category}`)}
    />
  )
}

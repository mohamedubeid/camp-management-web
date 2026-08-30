import { ChevronDown } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { filterSelectClassName } from '@/components/forms/field-styles'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

interface MultiSelectOption {
  id: string
  name: string
}

interface IdMultiSelectDropdownProps {
  options: MultiSelectOption[]
  value: string[]
  onChange: (next: string[]) => void
  emptyLabel?: string
  className?: string
  disabled?: boolean
}

export function IdMultiSelectDropdown({
  options,
  value,
  onChange,
  emptyLabel,
  className,
  disabled = false,
}: IdMultiSelectDropdownProps) {
  const { t } = useTranslation()
  const selected = new Set(value)
  const anyLabel = emptyLabel ?? t('reports.filters.any')

  const triggerLabel = (() => {
    if (value.length === 0) return anyLabel
    if (value.length === 1) {
      return options.find((option) => option.id === value[0])?.name ?? anyLabel
    }
    return t('people.filters.selectedCount', { count: value.length })
  })()

  function toggle(id: string, checked: boolean) {
    const next = new Set(selected)
    if (checked) next.add(id)
    else next.delete(id)
    onChange([...next])
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild disabled={disabled || options.length === 0}>
        <button
          type="button"
          className={cn(
            filterSelectClassName,
            'flex items-center justify-between gap-2 text-start',
            className,
          )}
        >
          <span className="min-w-0 truncate">{triggerLabel}</span>
          <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="max-h-60 w-(--radix-dropdown-menu-trigger-width)"
      >
        {options.length === 0 ? (
          <p className="px-2 py-1.5 text-sm text-muted-foreground">
            {t('common.notSet')}
          </p>
        ) : (
          options.map((option) => (
            <DropdownMenuCheckboxItem
              key={option.id}
              checked={selected.has(option.id)}
              onCheckedChange={(checked) =>
                toggle(option.id, Boolean(checked))
              }
              onSelect={(event) => event.preventDefault()}
            >
              <span className="min-w-0 truncate">{option.name}</span>
            </DropdownMenuCheckboxItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

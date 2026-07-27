import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

interface MultiSelectOption {
  id: string
  name: string
}

interface IdMultiSelectProps {
  options: MultiSelectOption[]
  value: string[]
  onChange: (next: string[]) => void
  emptyLabel?: string
  className?: string
  disabled?: boolean
}

export function IdMultiSelect({
  options,
  value,
  onChange,
  emptyLabel,
  className,
  disabled = false,
}: IdMultiSelectProps) {
  const { t } = useTranslation()
  const selected = new Set(value)

  function toggle(id: string) {
    if (disabled) return
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    onChange([...next])
  }

  if (options.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {emptyLabel ?? t('common.notSet')}
      </p>
    )
  }

  return (
    <div
      className={cn(
        'max-h-40 space-y-1 overflow-y-auto rounded-lg border border-border p-2',
        disabled && 'opacity-60',
        className,
      )}
    >
      {options.map((option) => (
        <label
          key={option.id}
          className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted/60"
        >
          <input
            type="checkbox"
            className="size-4"
            checked={selected.has(option.id)}
            disabled={disabled}
            onChange={() => toggle(option.id)}
          />
          <span>{option.name}</span>
        </label>
      ))}
    </div>
  )
}

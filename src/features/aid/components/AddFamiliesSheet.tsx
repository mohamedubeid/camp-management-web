import { useMemo, useState } from 'react'
import { Search, UserPlus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { personDisplayName } from '@/constants/demographics'
import {
  EMPTY_FAMILY_FILTERS,
  FamilyFiltersPanel,
  filtersStateToFamilyFilters,
  matchesFamilyFilters,
  matchingFilterNameLines,
  type FamilyFiltersState,
} from '@/features/family-query'
import { useCamps } from '@/hooks/useCamps'
import { useFamilyReportContexts } from '@/hooks/useFamilyReportContexts'
import { useCities, useGovernorates } from '@/hooks/useLookups'
import { useSections } from '@/hooks/useSections'
import { cn } from '@/lib/utils'

type AddFamiliesSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  existingFamilyIds: Set<string>
  onAdd: (familyIds: string[]) => Promise<unknown>
  filters: FamilyFiltersState
  onFiltersChange: (next: FamilyFiltersState) => void
  onFiltersApplied?: (next: FamilyFiltersState) => void
}

export function AddFamiliesSheet({
  open,
  onOpenChange,
  existingFamilyIds,
  onAdd,
  filters,
  onFiltersChange,
  onFiltersApplied,
}: AddFamiliesSheetProps) {
  const { t } = useTranslation()
  const { contexts, isLoading } = useFamilyReportContexts()
  const { camps } = useCamps()
  const { sections } = useSections()
  const { governorates } = useGovernorates()
  const { cities } = useCities()

  const [searched, setSearched] = useState(false)
  const [appliedFilters, setAppliedFilters] = useState(filters)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [isAdding, setIsAdding] = useState(false)

  const results = useMemo(() => {
    if (!searched) return []
    const familyFilters = filtersStateToFamilyFilters(appliedFilters)
    return contexts.filter(
      (ctx) =>
        !existingFamilyIds.has(ctx.family.id) &&
        matchesFamilyFilters(ctx, familyFilters),
    )
  }, [appliedFilters, contexts, existingFamilyIds, searched])

  function handleSearch() {
    setAppliedFilters(filters)
    onFiltersApplied?.(filters)
    setSearched(true)
    setSelected(new Set())
  }

  function toggleAll(checked: boolean) {
    if (!checked) {
      setSelected(new Set())
      return
    }
    setSelected(new Set(results.map((ctx) => ctx.family.id)))
  }

  function toggleOne(familyId: string, checked: boolean) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (checked) next.add(familyId)
      else next.delete(familyId)
      return next
    })
  }

  async function handleAdd() {
    if (selected.size === 0) return
    setIsAdding(true)
    try {
      await onAdd([...selected])
      toast.success(t('aid.toastFamiliesAdded', { count: selected.size }))
      setSelected(new Set())
      onOpenChange(false)
    } catch {
      toast.error(t('aid.addFamiliesFailed'))
    } finally {
      setIsAdding(false)
    }
  }

  const allSelected =
    results.length > 0 && results.every((ctx) => selected.has(ctx.family.id))

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="flex h-[92vh] max-h-[92vh] flex-col gap-0 p-0 sm:max-w-none"
      >
        <SheetHeader className="border-b border-border px-4 py-3 text-start">
          <SheetTitle>{t('aid.addFamiliesTitle')}</SheetTitle>
          <SheetDescription>{t('aid.addFamiliesHint')}</SheetDescription>
        </SheetHeader>

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          <FamilyFiltersPanel
            filters={filters}
            onChange={onFiltersChange}
            onReset={() => {
              onFiltersChange(EMPTY_FAMILY_FILTERS)
              onFiltersApplied?.(EMPTY_FAMILY_FILTERS)
              setAppliedFilters(EMPTY_FAMILY_FILTERS)
              setSearched(false)
              setSelected(new Set())
            }}
            camps={camps}
            sections={sections}
            governorates={governorates}
            cities={cities}
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button type="button" onClick={handleSearch} disabled={isLoading}>
              <Search className="size-4" />
              {t('aid.searchFamilies')}
            </Button>
            {searched ? (
              <p className="text-sm text-muted-foreground">
                {t('aid.foundFamilies', { count: results.length })}
              </p>
            ) : null}
          </div>

          {searched ? (
            <div className="overflow-hidden rounded-xl border border-border">
              <div className="flex items-center gap-2 border-b border-border bg-muted/40 px-3 py-2">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={allSelected}
                  onChange={(event) => toggleAll(event.target.checked)}
                  disabled={results.length === 0}
                />
                <span className="text-xs font-medium">
                  {t('aid.selectAll')}
                </span>
              </div>
              <div className="max-h-[40vh] overflow-y-auto">
                {results.length === 0 ? (
                  <p className="px-3 py-8 text-center text-sm text-muted-foreground">
                    {t('aid.noMatchingFamilies')}
                  </p>
                ) : (
                  <ul className="divide-y divide-border">
                    {results.map((ctx) => {
                      const checked = selected.has(ctx.family.id)
                      const headName = ctx.head
                        ? personDisplayName(ctx.head)
                        : t('common.emDash')
                      const matchingLines = matchingFilterNameLines(
                        ctx,
                        appliedFilters,
                        t,
                      )
                      return (
                        <li key={ctx.family.id}>
                          <label
                            className={cn(
                              'flex cursor-pointer items-center gap-3 px-3 py-2.5 text-sm hover:bg-muted/40',
                              checked && 'bg-primary/5',
                            )}
                          >
                            <input
                              type="checkbox"
                              className="size-4 accent-primary"
                              checked={checked}
                              onChange={(event) =>
                                toggleOne(ctx.family.id, event.target.checked)
                              }
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-medium">{headName}</p>
                              <p className="truncate text-xs text-muted-foreground">
                                {[
                                  ctx.section?.name,
                                  t('aid.familySizeShort', {
                                    count: ctx.familySize,
                                  }),
                                  ctx.family.phone,
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </p>
                              {matchingLines.length > 0 ? (
                                <ul className="mt-1 space-y-0.5">
                                  {matchingLines.map((line) => (
                                    <li
                                      key={line.field}
                                      className="truncate text-xs text-foreground/80"
                                    >
                                      <span className="font-medium">
                                        {line.label}:
                                      </span>{' '}
                                      {line.names}
                                    </li>
                                  ))}
                                </ul>
                              ) : null}
                            </div>
                          </label>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            </div>
          ) : null}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border px-4 py-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            {t('common.close')}
          </Button>
          <Button
            type="button"
            disabled={selected.size === 0 || isAdding}
            onClick={() => void handleAdd()}
          >
            <UserPlus className="size-4" />
            {isAdding
              ? t('common.saving')
              : t('aid.addSelected', { count: selected.size })}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}

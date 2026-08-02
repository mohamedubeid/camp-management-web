import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { type ColumnDef } from '@tanstack/react-table'
import { ArchiveRestore, Filter, RotateCcw, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { DataGrid } from '@/components/data-grid'
import { confirm } from '@/components/confirm-dialog'
import { Button } from '@/components/ui/button'
import {
  filterFieldClassName,
  filterSelectClassName,
} from '@/components/forms/field-styles'
import { personDisplayName } from '@/constants/demographics'
import { useArchivedFamilies } from '@/hooks/useFamilies'
import { usePeople } from '@/hooks/usePeople'
import { useSections } from '@/hooks/useSections'
import { cn } from '@/lib/utils'
import type { Family, Person, Section } from '@/types/entities'

type ArchivedFamilyRow = {
  family: Family
  sectionName: string
  headName: string
  headNationalId: string
  memberCount: number
  archivedAt: string
}

type ArchiveFilters = {
  headName: string
  headNationalId: string
  sectionId: string
}

const EMPTY_FILTERS: ArchiveFilters = {
  headName: '',
  headNationalId: '',
  sectionId: '',
}

function SoftBadge({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex max-w-full truncate rounded-md px-2 py-0.5 text-xs font-medium',
        className,
      )}
    >
      {children}
    </span>
  )
}

function FilterField({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <label className="block min-w-0 space-y-1.5">
      <span className="text-xs font-medium text-amber-900/80 dark:text-amber-100/80">
        {label}
      </span>
      {children}
    </label>
  )
}

function includesText(value: string | null | undefined, query: string) {
  if (!query.trim()) return true
  return (value ?? '').toLowerCase().includes(query.trim().toLowerCase())
}

function formatArchivedAt(value: string, locale: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

const archiveFilterFieldClassName = filterFieldClassName.replaceAll(
  'sky-500',
  'amber-500',
)
const archiveFilterSelectClassName = filterSelectClassName.replaceAll(
  'sky-500',
  'amber-500',
)

export function ArchiveFamiliesPage() {
  const { t, i18n } = useTranslation()
  const { sections } = useSections()
  const { people } = usePeople()
  const {
    families,
    isLoading,
    error,
    isSaving,
    restoreFamily,
    hardDeleteFamily,
  } = useArchivedFamilies()
  const [filters, setFilters] = useState<ArchiveFilters>(EMPTY_FILTERS)

  const personById = useMemo(
    () => new Map(people.map((person) => [person.id, person])),
    [people],
  )
  const sectionById = useMemo(
    () => new Map(sections.map((section) => [section.id, section])),
    [sections],
  )
  const memberCountByFamilyId = useMemo(() => {
    const counts = new Map<string, number>()
    for (const person of people) {
      counts.set(person.familyId, (counts.get(person.familyId) ?? 0) + 1)
    }
    return counts
  }, [people])

  const filtersActive = Object.values(filters).some((value) => value !== '')

  function updateFilter<K extends keyof ArchiveFilters>(
    key: K,
    value: ArchiveFilters[K],
  ) {
    setFilters((current) => ({ ...current, [key]: value }))
  }

  const handleRestore = useCallback(
    async (id: string) => {
      const confirmed = await confirm({
        title: t('archive.confirmRestoreTitle'),
        description: t('archive.confirmRestoreDescription'),
        confirmLabel: t('archive.restore'),
        variant: 'default',
        icon: 'restore',
      })
      if (!confirmed) return
      try {
        await restoreFamily(id)
        toast.success(t('archive.toastRestored'))
      } catch {
        // Error surfaced via hook.
      }
    },
    [restoreFamily, t],
  )

  const handleHardDelete = useCallback(
    async (id: string) => {
      const confirmed = await confirm({
        title: t('archive.confirmHardDeleteTitle'),
        description: t('archive.confirmHardDeleteDescription'),
        confirmLabel: t('archive.deletePermanently'),
        variant: 'destructive',
        icon: 'trash',
      })
      if (!confirmed) return
      try {
        await hardDeleteFamily(id)
        toast.success(t('archive.toastHardDeleted'))
      } catch {
        // Error surfaced via hook.
      }
    },
    [hardDeleteFamily, t],
  )

  const rows = useMemo((): ArchivedFamilyRow[] => {
    return families
      .map((family) => {
        const section: Section | undefined = sectionById.get(family.sectionId)
        const head: Person | null = family.headPersonId
          ? (personById.get(family.headPersonId) ?? null)
          : null
        return {
          family,
          sectionName: section?.name ?? t('common.emDash'),
          headName: head ? personDisplayName(head) : t('common.emDash'),
          headNationalId: head?.nationalId?.trim() || t('common.emDash'),
          memberCount: memberCountByFamilyId.get(family.id) ?? 0,
          archivedAt: family.deletedAt ?? '',
        }
      })
      .filter((row) => {
        if (filters.sectionId && row.family.sectionId !== filters.sectionId) {
          return false
        }
        if (!includesText(row.headName, filters.headName)) return false
        if (!includesText(row.headNationalId, filters.headNationalId)) {
          return false
        }
        return true
      })
  }, [
    families,
    filters,
    memberCountByFamilyId,
    personById,
    sectionById,
    t,
  ])

  const columns = useMemo((): ColumnDef<ArchivedFamilyRow, unknown>[] => {
    return [
      {
        id: 'headName',
        header: t('families.columns.headName'),
        accessorFn: (row) => row.headName,
        cell: ({ row }) => (
          <span className="font-medium">{row.original.headName}</span>
        ),
        size: 180,
      },
      {
        id: 'headNationalId',
        header: t('families.columns.headNationalId'),
        accessorFn: (row) => row.headNationalId,
        cell: ({ row }) => (
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {row.original.headNationalId}
          </span>
        ),
        size: 150,
      },
      {
        id: 'section',
        header: t('families.columns.section'),
        accessorFn: (row) => row.sectionName,
        cell: ({ row }) => (
          <SoftBadge className="bg-teal-500/15 text-teal-900 dark:text-teal-200">
            {row.original.sectionName}
          </SoftBadge>
        ),
        size: 140,
      },
      {
        id: 'memberCount',
        header: t('families.columns.memberCount'),
        accessorFn: (row) => row.memberCount,
        cell: ({ row }) => (
          <SoftBadge className="bg-emerald-500/15 text-emerald-900 dark:text-emerald-200">
            {row.original.memberCount}
          </SoftBadge>
        ),
        size: 120,
      },
      {
        id: 'archivedAt',
        header: t('archive.columns.archivedAt'),
        accessorFn: (row) => row.archivedAt,
        cell: ({ row }) =>
          row.original.archivedAt
            ? formatArchivedAt(row.original.archivedAt, i18n.language)
            : t('common.emDash'),
        size: 170,
      },
      {
        id: 'actions',
        header: t('families.columns.actions'),
        enableSorting: false,
        enableHiding: false,
        meta: { excludeFromExport: true },
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSaving}
              onClick={() => void handleRestore(row.original.family.id)}
            >
              <ArchiveRestore data-icon="inline-start" />
              {t('archive.restore')}
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={isSaving}
              onClick={() => void handleHardDelete(row.original.family.id)}
            >
              <Trash2 data-icon="inline-start" />
              {t('archive.deletePermanently')}
            </Button>
          </div>
        ),
        size: 260,
      },
    ]
  }, [handleHardDelete, handleRestore, i18n.language, isSaving, t])

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 text-start">
      <section className="overflow-hidden rounded-2xl border border-amber-500/20 bg-amber-500/4 shadow-sm">
        <div className="border-b border-amber-500/15 bg-amber-500/10 px-4 py-4 sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">
              {t('archive.pageTitle')}
            </h1>
            {!isLoading ? (
              <SoftBadge className="bg-background/80 text-amber-900 dark:text-amber-100">
                {t('archive.familyCount', { count: families.length })}
              </SoftBadge>
            ) : null}
          </div>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            {t('archive.description')}
          </p>
        </div>
      </section>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      {!isLoading && families.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-amber-500/30 bg-amber-500/3 px-6 py-12 text-center">
          <p className="text-sm font-medium">{t('archive.emptyTitle')}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('archive.emptyHint')}
          </p>
        </div>
      ) : (
        <>
          <section className="overflow-hidden rounded-2xl border border-amber-500/20 bg-amber-500/4 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-amber-500/15 bg-amber-500/10 px-4 py-3">
              <div className="flex items-start gap-2">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-800 dark:text-amber-200">
                  <Filter className="size-4" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold tracking-tight">
                    {t('families.filtersTitle')}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {t('archive.filtersHint')}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!filtersActive}
                className="border-amber-500/25 bg-background/80"
                onClick={() => setFilters(EMPTY_FILTERS)}
              >
                <RotateCcw data-icon="inline-start" />
                {t('families.clearFilters')}
              </Button>
            </div>

            <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
              <FilterField label={t('families.columns.headName')}>
                <input
                  className={archiveFilterFieldClassName}
                  value={filters.headName}
                  placeholder={t('families.columns.headName')}
                  onChange={(event) =>
                    updateFilter('headName', event.target.value)
                  }
                />
              </FilterField>

              <FilterField label={t('families.columns.headNationalId')}>
                <input
                  className={archiveFilterFieldClassName}
                  value={filters.headNationalId}
                  inputMode="numeric"
                  placeholder={t('families.columns.headNationalId')}
                  onChange={(event) =>
                    updateFilter('headNationalId', event.target.value)
                  }
                />
              </FilterField>

              <FilterField label={t('families.columns.section')}>
                <select
                  className={archiveFilterSelectClassName}
                  value={filters.sectionId}
                  onChange={(event) =>
                    updateFilter('sectionId', event.target.value)
                  }
                >
                  <option value="">{t('families.allSections')}</option>
                  {sections.map((section) => (
                    <option key={section.id} value={section.id}>
                      {section.name}
                    </option>
                  ))}
                </select>
              </FilterField>
            </div>
          </section>

          <DataGrid
            data={rows}
            columns={columns}
            isLoading={isLoading}
            emptyMessage={t('archive.emptyFiltered')}
            enableSearch={false}
            exportFileName="archived-families"
          />
        </>
      )}
    </div>
  )
}

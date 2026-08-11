import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { type ColumnDef } from '@tanstack/react-table'
import { ArchiveRestore, Eye, Filter, RotateCcw, Trash2 } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { DataGrid } from '@/components/data-grid'
import { confirm } from '@/components/confirm-dialog'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/common/PageHeader'
import {
  TableActionButton,
  TableActions,
} from '@/components/common/TableActions'
import { SectionBadge } from '@/components/common/ValueBadges'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  filterFieldClassName,
  filterSelectClassName,
} from '@/components/forms/field-styles'
import { personDisplayName } from '@/constants/demographics'
import { ROUTES } from '@/constants/routes'
import { FamilyDetailsDialog } from '@/features/families/components/FamilyDetailsDialog'
import type { FamilyReportContext } from '@/features/reports/lib/family-column-catalog'
import { useArchivedFamilies } from '@/hooks/useFamilies'
import { useAllActivePeople } from '@/hooks/usePeople'
import { useSections } from '@/hooks/useSections'
import { translateMessage } from '@/lib/i18n'
import { reportService } from '@/services/report.service'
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

function FilterField({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <label className="block min-w-0 space-y-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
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

export function ArchiveFamiliesPage() {
  const { t, i18n } = useTranslation()
  const location = useLocation()
  const navigate = useNavigate()
  const { sections } = useSections()
  const { people } = useAllActivePeople()
  const {
    families,
    isLoading,
    error,
    isSaving,
    restoreFamily,
    hardDeleteFamily,
  } = useArchivedFamilies()
  const [filters, setFilters] = useState<ArchiveFilters>(EMPTY_FILTERS)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [detailsContext, setDetailsContext] =
    useState<FamilyReportContext | null>(null)

  const openDetails = useCallback(async (familyId: string) => {
    const context = await reportService.buildFamilyContextById(familyId)
    if (!context || !context.family.deletedAt) {
      toast.error(t('archive.detailsNotFound'))
      return
    }
    setDetailsContext(context)
    setDetailsOpen(true)
  }, [t])

  useEffect(() => {
    const state = location.state as { openArchivedFamilyId?: string } | null
    const familyId = state?.openArchivedFamilyId
    if (!familyId || isLoading) return
    void openDetails(familyId)
    navigate(ROUTES.archive, { replace: true, state: null })
  }, [isLoading, location.state, navigate, openDetails])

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
        setDetailsOpen(false)
        setDetailsContext(null)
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
        setDetailsOpen(false)
        setDetailsContext(null)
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
        meta: { isPrimary: true },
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
          <SectionBadge sectionId={row.original.family.sectionId}>
            {row.original.sectionName}
          </SectionBadge>
        ),
        size: 140,
      },
      {
        id: 'memberCount',
        header: t('families.columns.memberCount'),
        accessorFn: (row) => row.memberCount,
        cell: ({ row }) => (
          <Badge variant="success">{row.original.memberCount}</Badge>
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
          <TableActions>
            <TableActionButton
              type="button"
              tone="primary"
              disabled={isSaving}
              onClick={() => void openDetails(row.original.family.id)}
            >
              <Eye className="size-3.5" />
              {t('families.open')}
            </TableActionButton>
            <TableActionButton
              type="button"
              tone="success"
              disabled={isSaving}
              onClick={() => void handleRestore(row.original.family.id)}
            >
              <ArchiveRestore className="size-3.5" />
              {t('archive.restore')}
            </TableActionButton>
            <TableActionButton
              type="button"
              tone="danger"
              disabled={isSaving}
              onClick={() => void handleHardDelete(row.original.family.id)}
            >
              <Trash2 className="size-3.5" />
              {t('archive.deletePermanently')}
            </TableActionButton>
          </TableActions>
        ),
        size: 320,
      },
    ]
  }, [handleHardDelete, handleRestore, i18n.language, isSaving, openDetails, t])

  return (
    <div className="space-y-6 text-start">
      <PageHeader
        title={t('archive.pageTitle')}
        description={t('archive.description')}
        badge={
          !isLoading ? (
            <Badge variant="warning">
              {t('archive.familyCount', { count: families.length })}
            </Badge>
          ) : null
        }
      />

      {error ? (
        <p className="text-sm text-destructive">
          {translateMessage(t, error)}
        </p>
      ) : null}

      {!isLoading && families.length === 0 ? (
        <EmptyState
          icon={ArchiveRestore}
          title={t('archive.emptyTitle')}
          description={t('archive.emptyHint')}
        />
      ) : (
        <>
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 space-y-0">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-800 dark:text-amber-300">
                  <Filter className="size-4" />
                </span>
                <div>
                  <CardTitle className="text-sm">
                    {t('families.filtersTitle')}
                  </CardTitle>
                  <CardDescription>{t('archive.filtersHint')}</CardDescription>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!filtersActive}
                onClick={() => setFilters(EMPTY_FILTERS)}
              >
                <RotateCcw data-icon="inline-start" />
                {t('families.clearFilters')}
              </Button>
            </CardHeader>

            <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <FilterField label={t('families.columns.headName')}>
                <input
                  className={filterFieldClassName}
                  value={filters.headName}
                  placeholder={t('families.columns.headName')}
                  onChange={(event) =>
                    updateFilter('headName', event.target.value)
                  }
                />
              </FilterField>

              <FilterField label={t('families.columns.headNationalId')}>
                <input
                  className={filterFieldClassName}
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
                  className={filterSelectClassName}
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
            </CardContent>
          </Card>

          <DataGrid
            data={rows}
            columns={columns}
            isLoading={isLoading}
            emptyMessage={t('archive.emptyFiltered')}
            enableSearch={false}
            exportFileName="archived-families"
          />

          <FamilyDetailsDialog
            open={detailsOpen}
            onOpenChange={(open) => {
              setDetailsOpen(open)
              if (!open) setDetailsContext(null)
            }}
            context={detailsContext}
            variant="archived"
            isBusy={isSaving}
            onRestore={() => {
              if (!detailsContext) return
              void handleRestore(detailsContext.family.id)
            }}
            onPermanentDelete={() => {
              if (!detailsContext) return
              void handleHardDelete(detailsContext.family.id)
            }}
          />
        </>
      )}
    </div>
  )
}

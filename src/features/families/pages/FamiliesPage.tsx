import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { type ColumnDef } from '@tanstack/react-table'
import { Database, Filter, Plus, RotateCcw, Users, Archive, Eye } from 'lucide-react'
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
import {
  CountBadge,
  GenderBadge,
  MaritalBadge,
  SectionBadge,
} from '@/components/common/ValueBadges'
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
import {
  GENDER_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  personDisplayName,
} from '@/constants/demographics'
import { ROUTES } from '@/constants/routes'
import { useFamilies } from '@/hooks/useFamilies'
import { usePeople } from '@/hooks/usePeople'
import { useSections } from '@/hooks/useSections'
import { seedDemoFamilies } from '@/services/seed-families.service'
import type { Family, Gender, MaritalStatus, Person, Section } from '@/types/entities'

type FamilyRow = {
  family: Family
  sectionName: string
  head: Person | null
  headName: string
  headNationalId: string
  headGender: string
  headGenderValue: Gender | null
  headMaritalStatus: string
  headMaritalStatusValue: MaritalStatus | null
  memberCount: number
  maleCount: number
  femaleCount: number
}

type FamilyFilters = {
  headName: string
  headNationalId: string
  gender: '' | Gender
  maritalStatus: '' | MaritalStatus
  phone: string
  alternatePhone: string
  sectionId: string
}

const EMPTY_FILTERS: FamilyFilters = {
  headName: '',
  headNationalId: '',
  gender: '',
  maritalStatus: '',
  phone: '',
  alternatePhone: '',
  sectionId: '',
}

function genderLabel(t: (key: string) => string, gender: Gender | undefined) {
  if (!gender) return t('common.emDash')
  const labelKey = GENDER_OPTIONS.find((option) => option.value === gender)
    ?.labelKey
  return labelKey ? t(labelKey) : gender
}

function maritalLabel(
  t: (key: string) => string,
  status: MaritalStatus | null | undefined,
) {
  if (!status) return t('common.emDash')
  const labelKey = MARITAL_STATUS_OPTIONS.find(
    (option) => option.value === status,
  )?.labelKey
  return labelKey ? t(labelKey) : status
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

export function FamiliesPage() {
  const { t } = useTranslation()
  const { sections } = useSections()
  const { people } = usePeople()
  const { families, isLoading, error, isSaving, deleteFamily } = useFamilies()
  const [filters, setFilters] = useState<FamilyFilters>(EMPTY_FILTERS)
  const [isSeeding, setIsSeeding] = useState(false)

  const personById = useMemo(
    () => new Map(people.map((person) => [person.id, person])),
    [people],
  )
  const sectionById = useMemo(
    () => new Map(sections.map((section) => [section.id, section])),
    [sections],
  )

  const memberStatsByFamilyId = useMemo(() => {
    const stats = new Map<
      string,
      { total: number; male: number; female: number }
    >()
    for (const person of people) {
      const current = stats.get(person.familyId) ?? {
        total: 0,
        male: 0,
        female: 0,
      }
      current.total += 1
      if (person.gender === 'MALE') current.male += 1
      if (person.gender === 'FEMALE') current.female += 1
      stats.set(person.familyId, current)
    }
    return stats
  }, [people])

  const filtersActive = Object.values(filters).some((value) => value !== '')

  function updateFilter<K extends keyof FamilyFilters>(
    key: K,
    value: FamilyFilters[K],
  ) {
    setFilters((current) => ({ ...current, [key]: value }))
  }

  async function handleSeedDemo() {
    setIsSeeding(true)
    try {
      const result = await seedDemoFamilies(60)
      toast.success(
        t('families.seedDemoSuccess', {
          families: result.familiesAdded,
          people: result.peopleAdded,
        }),
      )
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : t('families.seedDemoFailed'),
      )
    } finally {
      setIsSeeding(false)
    }
  }

  async function handleArchive(id: string) {
    const confirmed = await confirm({
      title: t('families.confirmArchiveTitle'),
      description: t('families.confirmArchiveDescription'),
      confirmLabel: t('families.archive'),
      variant: 'warning',
      icon: 'archive',
    })
    if (!confirmed) return
    try {
      await deleteFamily(id)
      toast.success(t('families.toastArchived'))
    } catch {
      // Error is already surfaced via the families hook.
    }
  }

  const rows = useMemo((): FamilyRow[] => {
    return families
      .map((family) => {
        const section: Section | undefined = sectionById.get(family.sectionId)
        const head = family.headPersonId
          ? (personById.get(family.headPersonId) ?? null)
          : null
        return {
          family,
          sectionName: section?.name ?? t('common.emDash'),
          head,
          headName: head ? personDisplayName(head) : t('common.emDash'),
          headNationalId: head?.nationalId?.trim() || t('common.emDash'),
          headGender: genderLabel(t, head?.gender),
          headGenderValue: head?.gender ?? null,
          headMaritalStatus: maritalLabel(t, head?.maritalStatus),
          headMaritalStatusValue: head?.maritalStatus ?? null,
          memberCount: memberStatsByFamilyId.get(family.id)?.total ?? 0,
          maleCount: memberStatsByFamilyId.get(family.id)?.male ?? 0,
          femaleCount: memberStatsByFamilyId.get(family.id)?.female ?? 0,
        }
      })
      .filter((row) => {
        if (filters.sectionId && row.family.sectionId !== filters.sectionId) {
          return false
        }
        if (filters.gender && row.headGenderValue !== filters.gender) {
          return false
        }
        if (
          filters.maritalStatus &&
          row.headMaritalStatusValue !== filters.maritalStatus
        ) {
          return false
        }
        if (!includesText(row.headName, filters.headName)) return false
        if (!includesText(row.headNationalId, filters.headNationalId)) {
          return false
        }
        if (!includesText(row.family.phone, filters.phone)) return false
        if (!includesText(row.family.alternatePhone, filters.alternatePhone)) {
          return false
        }
        return true
      })
  }, [families, filters, memberStatsByFamilyId, personById, sectionById, t])

  const columns = useMemo((): ColumnDef<FamilyRow, unknown>[] => {
    return [
      {
        id: 'headName',
        header: t('families.columns.headName'),
        accessorFn: (row) => row.headName,
        meta: { isPrimary: true },
        cell: ({ row }) => (
          <span className="font-medium text-foreground">
            {row.original.headName}
          </span>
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
        id: 'headGender',
        header: t('families.columns.headGender'),
        accessorFn: (row) => row.headGender,
        cell: ({ row }) => (
          <GenderBadge gender={row.original.headGenderValue}>
            {row.original.headGender}
          </GenderBadge>
        ),
        size: 100,
      },
      {
        id: 'headMaritalStatus',
        header: t('families.columns.headMaritalStatus'),
        accessorFn: (row) => row.headMaritalStatus,
        cell: ({ row }) => (
          <MaritalBadge status={row.original.headMaritalStatusValue}>
            {row.original.headMaritalStatus}
          </MaritalBadge>
        ),
        size: 130,
      },
      {
        id: 'phone',
        header: t('families.columns.phone'),
        accessorFn: (row) => row.family.phone ?? '',
        cell: ({ row }) => (
          <span className="tabular-nums">
            {row.original.family.phone?.trim() || t('common.emDash')}
          </span>
        ),
        size: 130,
      },
      {
        id: 'alternatePhone',
        header: t('families.columns.alternatePhone'),
        accessorFn: (row) => row.family.alternatePhone ?? '',
        cell: ({ row }) => (
          <span className="tabular-nums text-muted-foreground">
            {row.original.family.alternatePhone?.trim() || t('common.emDash')}
          </span>
        ),
        size: 130,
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
          <CountBadge>{row.original.memberCount}</CountBadge>
        ),
        size: 120,
      },
      {
        id: 'maleCount',
        header: t('families.columns.maleCount'),
        accessorFn: (row) => row.maleCount,
        cell: ({ row }) => (
          <CountBadge tone="male">{row.original.maleCount}</CountBadge>
        ),
        size: 90,
      },
      {
        id: 'femaleCount',
        header: t('families.columns.femaleCount'),
        accessorFn: (row) => row.femaleCount,
        cell: ({ row }) => (
          <CountBadge tone="female">{row.original.femaleCount}</CountBadge>
        ),
        size: 90,
      },
      {
        id: 'actions',
        header: t('families.columns.actions'),
        enableSorting: false,
        enableHiding: false,
        meta: { excludeFromExport: true },
        cell: ({ row }) => (
          <TableActions>
            <TableActionButton asChild type="button" tone="primary">
              <Link to={ROUTES.familyDetail(row.original.family.id)}>
                <Eye className="size-3.5" />
                {t('families.open')}
              </Link>
            </TableActionButton>
            <TableActionButton
              type="button"
              tone="danger"
              disabled={isSaving}
              onClick={() => void handleArchive(row.original.family.id)}
            >
              <Archive className="size-3.5" />
              {t('families.archive')}
            </TableActionButton>
          </TableActions>
        ),
        size: 180,
      },
    ]
  }, [isSaving, t])

  return (
    <div className="space-y-6 text-start">
      <PageHeader
        title={t('families.pageTitle')}
        description={t('families.description')}
        badge={
          !isLoading ? (
            <Badge variant="muted">
              {t('families.familyCount', { count: families.length })}
            </Badge>
          ) : null
        }
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              disabled={isSeeding || isSaving}
              onClick={() => void handleSeedDemo()}
            >
              <Database data-icon="inline-start" />
              {isSeeding ? t('common.saving') : t('families.seedDemo')}
            </Button>
            <Button asChild type="button" disabled={sections.length === 0}>
              <Link to={ROUTES.familyNew}>
                <Plus data-icon="inline-start" />
                {t('nav.newFamily')}
              </Link>
            </Button>
          </>
        }
      />

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      {!isLoading && families.length === 0 ? (
        <EmptyState
          icon={Users}
          title={t('families.emptyTitle')}
          description={t('families.emptyHint')}
          action={
            <>
              <Button
                type="button"
                variant="outline"
                disabled={isSeeding}
                onClick={() => void handleSeedDemo()}
              >
                <Database data-icon="inline-start" />
                {isSeeding ? t('common.saving') : t('families.seedDemo')}
              </Button>
              {sections.length > 0 ? (
                <Button asChild type="button">
                  <Link to={ROUTES.familyNew}>
                    <Plus data-icon="inline-start" />
                    {t('nav.newFamily')}
                  </Link>
                </Button>
              ) : null}
            </>
          }
        />
      ) : (
        <>
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 space-y-0">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Filter className="size-4" />
                </span>
                <div>
                  <CardTitle className="text-sm">
                    {t('families.filtersTitle')}
                  </CardTitle>
                  <CardDescription>{t('families.filtersHint')}</CardDescription>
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

            <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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

              <FilterField label={t('families.columns.headGender')}>
                <select
                  className={filterSelectClassName}
                  value={filters.gender}
                  onChange={(event) =>
                    updateFilter(
                      'gender',
                      event.target.value as FamilyFilters['gender'],
                    )
                  }
                >
                  <option value="">{t('families.allGenders')}</option>
                  {GENDER_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {t(option.labelKey)}
                    </option>
                  ))}
                </select>
              </FilterField>

              <FilterField label={t('families.columns.headMaritalStatus')}>
                <select
                  className={filterSelectClassName}
                  value={filters.maritalStatus}
                  onChange={(event) =>
                    updateFilter(
                      'maritalStatus',
                      event.target.value as FamilyFilters['maritalStatus'],
                    )
                  }
                >
                  <option value="">{t('families.allMaritalStatuses')}</option>
                  {MARITAL_STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {t(option.labelKey)}
                    </option>
                  ))}
                </select>
              </FilterField>

              <FilterField label={t('families.columns.phone')}>
                <input
                  className={filterFieldClassName}
                  value={filters.phone}
                  inputMode="tel"
                  placeholder={t('families.columns.phone')}
                  onChange={(event) =>
                    updateFilter('phone', event.target.value)
                  }
                />
              </FilterField>

              <FilterField label={t('families.columns.alternatePhone')}>
                <input
                  className={filterFieldClassName}
                  value={filters.alternatePhone}
                  inputMode="tel"
                  placeholder={t('families.columns.alternatePhone')}
                  onChange={(event) =>
                    updateFilter('alternatePhone', event.target.value)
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
            emptyMessage={t('families.emptyFiltered')}
            enableSearch={false}
            exportFileName="families"
          />
        </>
      )}
    </div>
  )
}

import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { type ColumnDef } from '@tanstack/react-table'
import { Database, Filter, Plus, RotateCcw, Users } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { DataGrid } from '@/components/data-grid'
import { Button } from '@/components/ui/button'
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
import { cn } from '@/lib/utils'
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
}

type FamilyFilters = {
  headName: string
  headNationalId: string
  gender: '' | Gender
  maritalStatus: '' | MaritalStatus
  phone: string
  alternatePhone: string
  sectionId: string
  memberCountMin: string
  memberCountMax: string
}

const EMPTY_FILTERS: FamilyFilters = {
  headName: '',
  headNationalId: '',
  gender: '',
  maritalStatus: '',
  phone: '',
  alternatePhone: '',
  sectionId: '',
  memberCountMin: '',
  memberCountMax: '',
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
      <span className="text-xs font-medium text-sky-900/80 dark:text-sky-100/80">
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

  const memberCountByFamilyId = useMemo(() => {
    const counts = new Map<string, number>()
    for (const person of people) {
      counts.set(person.familyId, (counts.get(person.familyId) ?? 0) + 1)
    }
    return counts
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

  async function handleDelete(id: string) {
    const confirmed = window.confirm(t('families.confirmDelete'))
    if (!confirmed) return
    try {
      await deleteFamily(id)
      toast.success(t('families.toastDeleted'))
    } catch {
      // Error is already surfaced via the families hook.
    }
  }

  const rows = useMemo((): FamilyRow[] => {
    const minMembers = filters.memberCountMin.trim()
      ? Number(filters.memberCountMin)
      : null
    const maxMembers = filters.memberCountMax.trim()
      ? Number(filters.memberCountMax)
      : null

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
          memberCount: memberCountByFamilyId.get(family.id) ?? 0,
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
        if (minMembers != null && !Number.isNaN(minMembers)) {
          if (row.memberCount < minMembers) return false
        }
        if (maxMembers != null && !Number.isNaN(maxMembers)) {
          if (row.memberCount > maxMembers) return false
        }
        return true
      })
  }, [families, filters, memberCountByFamilyId, personById, sectionById, t])

  const columns = useMemo((): ColumnDef<FamilyRow, unknown>[] => {
    return [
      {
        id: 'headName',
        header: t('families.columns.headName'),
        accessorFn: (row) => row.headName,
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
        cell: ({ row }) => {
          const gender = row.original.headGenderValue
          return (
            <SoftBadge
              className={
                gender === 'MALE'
                  ? 'bg-sky-500/15 text-sky-800 dark:text-sky-200'
                  : gender === 'FEMALE'
                    ? 'bg-rose-500/15 text-rose-800 dark:text-rose-200'
                    : 'bg-muted text-muted-foreground'
              }
            >
              {row.original.headGender}
            </SoftBadge>
          )
        },
        size: 100,
      },
      {
        id: 'headMaritalStatus',
        header: t('families.columns.headMaritalStatus'),
        accessorFn: (row) => row.headMaritalStatus,
        cell: ({ row }) => (
          <SoftBadge className="bg-amber-500/15 text-amber-900 dark:text-amber-200">
            {row.original.headMaritalStatus}
          </SoftBadge>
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
        id: 'actions',
        header: t('families.columns.actions'),
        enableSorting: false,
        enableHiding: false,
        meta: { excludeFromExport: true },
        cell: ({ row }) => (
          <div className="flex gap-2">
            <Button asChild type="button" variant="outline" size="sm">
              <Link to={ROUTES.familyDetail(row.original.family.id)}>
                {t('families.open')}
              </Link>
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={isSaving}
              onClick={() => void handleDelete(row.original.family.id)}
            >
              {t('common.delete')}
            </Button>
          </div>
        ),
        size: 160,
      },
    ]
  }, [isSaving, t])

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 text-start">
      <section className="overflow-hidden rounded-2xl border border-sky-500/20 bg-sky-500/4 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-sky-500/15 bg-sky-500/10 px-4 py-4 sm:px-5">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">
                {t('families.pageTitle')}
              </h1>
              {!isLoading ? (
                <SoftBadge className="bg-background/80 text-sky-900 dark:text-sky-100">
                  {t('families.familyCount', { count: families.length })}
                </SoftBadge>
              ) : null}
            </div>
            <p className="max-w-2xl text-sm text-muted-foreground">
              {t('families.description')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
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
          </div>
        </div>
      </section>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      {!isLoading && families.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-sky-500/30 bg-sky-500/3 px-6 py-12 text-center">
          <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-sky-500/15 text-sky-700 dark:text-sky-300">
            <Users className="size-6" />
          </div>
          <p className="text-sm font-medium">{t('families.emptyTitle')}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('families.emptyHint')}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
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
          </div>
        </div>
      ) : (
        <>
          <section className="overflow-hidden rounded-2xl border border-sky-500/20 bg-sky-500/4 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sky-500/15 bg-sky-500/10 px-4 py-3">
              <div className="flex items-start gap-2">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/15 text-sky-800 dark:text-sky-200">
                  <Filter className="size-4" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold tracking-tight">
                    {t('families.filtersTitle')}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {t('families.filtersHint')}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!filtersActive}
                className="border-sky-500/25 bg-background/80"
                onClick={() => setFilters(EMPTY_FILTERS)}
              >
                <RotateCcw data-icon="inline-start" />
                {t('families.clearFilters')}
              </Button>
            </div>

            <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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

              <FilterField label={t('families.memberCountMin')}>
                <input
                  type="number"
                  min={0}
                  className={filterFieldClassName}
                  value={filters.memberCountMin}
                  placeholder="0"
                  onChange={(event) =>
                    updateFilter('memberCountMin', event.target.value)
                  }
                />
              </FilterField>

              <FilterField label={t('families.memberCountMax')}>
                <input
                  type="number"
                  min={0}
                  className={filterFieldClassName}
                  value={filters.memberCountMax}
                  placeholder="20"
                  onChange={(event) =>
                    updateFilter('memberCountMax', event.target.value)
                  }
                />
              </FilterField>
            </div>
          </section>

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

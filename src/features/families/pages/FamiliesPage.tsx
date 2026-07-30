import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { type ColumnDef } from '@tanstack/react-table'
import { Plus, Users } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { DataGrid } from '@/components/data-grid'
import { Button } from '@/components/ui/button'
import { selectClassName } from '@/components/forms/field-styles'
import {
  GENDER_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  personDisplayName,
} from '@/constants/demographics'
import { ROUTES } from '@/constants/routes'
import { useFamilies } from '@/hooks/useFamilies'
import { usePeople } from '@/hooks/usePeople'
import { useSections } from '@/hooks/useSections'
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
  memberCount: number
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

export function FamiliesPage() {
  const { t } = useTranslation()
  const { sections } = useSections()
  const { people } = usePeople()
  const { families, isLoading, error, isSaving, deleteFamily } = useFamilies()
  const [sectionFilter, setSectionFilter] = useState('')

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
    return families
      .filter((family) =>
        sectionFilter ? family.sectionId === sectionFilter : true,
      )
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
          memberCount: memberCountByFamilyId.get(family.id) ?? 0,
        }
      })
  }, [families, memberCountByFamilyId, personById, sectionById, sectionFilter, t])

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

  function getRowSearchText(row: FamilyRow) {
    return [
      row.headName,
      row.headNationalId,
      row.headGender,
      row.headMaritalStatus,
      row.family.phone,
      row.family.alternatePhone,
      row.sectionName,
      row.family.notes,
      row.head?.firstName,
      row.head?.fatherName,
      row.head?.lastName,
    ]
      .filter(Boolean)
      .join(' ')
  }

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
          <Button asChild type="button" disabled={sections.length === 0}>
            <Link to={ROUTES.familyNew}>
              <Plus data-icon="inline-start" />
              {t('nav.newFamily')}
            </Link>
          </Button>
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
        </div>
      ) : (
        <DataGrid
          data={rows}
          columns={columns}
          isLoading={isLoading}
          emptyMessage={t('families.emptyFiltered')}
          searchPlaceholder={t('families.searchPlaceholder')}
          getRowSearchText={getRowSearchText}
          exportFileName="families"
          toolbarExtra={
            <label className="flex items-center gap-2 text-sm">
              <span className="whitespace-nowrap font-medium">
                {t('families.filterSection')}
              </span>
              <select
                className={`${selectClassName} w-auto min-w-40 bg-background`}
                value={sectionFilter}
                onChange={(event) => setSectionFilter(event.target.value)}
              >
                <option value="">{t('families.allSections')}</option>
                {sections.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.name}
                  </option>
                ))}
              </select>
            </label>
          }
        />
      )}
    </div>
  )
}

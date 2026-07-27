import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { type ColumnDef } from '@tanstack/react-table'
import { Plus, Users } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { DataGrid } from '@/components/data-grid'
import { Button } from '@/components/ui/button'
import { selectClassName } from '@/components/forms/field-styles'
import {
  FAMILY_ROLE_OPTIONS,
  personDisplayName,
} from '@/constants/demographics'
import { ROUTES } from '@/constants/routes'
import { useFamilies } from '@/hooks/useFamilies'
import { usePeople } from '@/hooks/usePeople'
import { useSections } from '@/hooks/useSections'
import type { Family, Person, Section } from '@/types/entities'

type FamilyRow = {
  family: Family
  sectionName: string
  head: Person | null
  headName: string
  headNationalId: string
  headRole: string
}

function roleLabel(
  t: (key: string) => string,
  role: Person['familyRole'] | undefined,
) {
  if (!role) return t('common.emDash')
  const labelKey = FAMILY_ROLE_OPTIONS.find(
    (option) => option.value === role,
  )?.labelKey
  return labelKey ? t(labelKey) : role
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

  async function handleDelete(id: string) {
    const confirmed = window.confirm(t('families.confirmDelete'))
    if (!confirmed) return
    await deleteFamily(id)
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
          headRole: roleLabel(t, head?.familyRole),
        }
      })
  }, [families, personById, sectionById, sectionFilter, t])

  const columns = useMemo((): ColumnDef<FamilyRow, unknown>[] => {
    return [
      {
        id: 'section',
        header: t('families.columns.section'),
        accessorFn: (row) => row.sectionName,
        cell: ({ row }) => row.original.sectionName,
        size: 140,
      },
      {
        id: 'phone',
        header: t('families.columns.phone'),
        accessorFn: (row) => row.family.phone ?? '',
        cell: ({ row }) => row.original.family.phone?.trim() || t('common.emDash'),
        size: 130,
      },
      {
        id: 'alternatePhone',
        header: t('families.columns.alternatePhone'),
        accessorFn: (row) => row.family.alternatePhone ?? '',
        cell: ({ row }) =>
          row.original.family.alternatePhone?.trim() || t('common.emDash'),
        size: 130,
      },
      {
        id: 'headName',
        header: t('families.columns.headName'),
        accessorFn: (row) => row.headName,
        cell: ({ row }) => row.original.headName,
        size: 180,
      },
      {
        id: 'headNationalId',
        header: t('families.columns.headNationalId'),
        accessorFn: (row) => row.headNationalId,
        cell: ({ row }) => row.original.headNationalId,
        size: 150,
      },
      {
        id: 'headRole',
        header: t('families.columns.headRole'),
        accessorFn: (row) => row.headRole,
        cell: ({ row }) => row.original.headRole,
        size: 120,
      },
      {
        id: 'notes',
        header: t('families.columns.notes'),
        accessorFn: (row) => row.family.notes ?? '',
        cell: ({ row }) => row.original.family.notes?.trim() || t('common.emDash'),
        size: 160,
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
      row.sectionName,
      row.family.phone,
      row.family.alternatePhone,
      row.family.notes,
      row.headName,
      row.headNationalId,
      row.headRole,
      row.head?.firstName,
      row.head?.fatherName,
      row.head?.lastName,
    ]
      .filter(Boolean)
      .join(' ')
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 text-start">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            {t('families.pageTitle')}
          </h1>
          <p className="text-sm text-muted-foreground">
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

      {sections.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {t('families.needSetup')}{' '}
          <Link to={ROUTES.settings} className="underline">
            {t('common.goToSettings')}
          </Link>
        </p>
      ) : null}

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      {!isLoading && families.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border px-6 py-10 text-center">
          <Users className="mx-auto mb-3 size-8 text-muted-foreground" />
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
                className={`${selectClassName} w-auto min-w-40`}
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

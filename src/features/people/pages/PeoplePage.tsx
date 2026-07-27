import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { type ColumnDef } from '@tanstack/react-table'
import { Plus, UserRound } from 'lucide-react'

import { DataGrid } from '@/components/data-grid'
import { Button } from '@/components/ui/button'
import {
  FAMILY_ROLE_OPTIONS,
  GENDER_OPTIONS,
  personDisplayName,
} from '@/constants/demographics'
import { ROUTES } from '@/constants/routes'
import { PersonEditorSheet } from '@/features/people/components/PersonEditorSheet'
import { useCamps } from '@/hooks/useCamps'
import { useFamilies } from '@/hooks/useFamilies'
import { usePeople } from '@/hooks/usePeople'
import { useSections } from '@/hooks/useSections'
import type { Person } from '@/types/entities'

type PersonRow = {
  person: Person
  name: string
  roleLabel: string
  isHead: boolean
  sectionName: string
  genderLabel: string
}

export function PeoplePage() {
  const { t } = useTranslation()
  const { people, isLoading } = usePeople()
  const { families } = useFamilies()
  const { sections } = useSections()
  const { camps } = useCamps()
  const [sheetOpen, setSheetOpen] = useState(false)
  const [sheetMode, setSheetMode] = useState<'create' | 'edit'>('create')
  const [editingPerson, setEditingPerson] = useState<Person | null>(null)

  const rows = useMemo((): PersonRow[] => {
    const sectionById = new Map(sections.map((section) => [section.id, section]))
    const familyById = new Map(families.map((family) => [family.id, family]))

    return people.map((person) => {
      const family = familyById.get(person.familyId)
      const section = family
        ? sectionById.get(family.sectionId)
        : undefined
      const roleLabel = t(
        FAMILY_ROLE_OPTIONS.find((option) => option.value === person.familyRole)
          ?.labelKey ?? person.familyRole,
      )
      const genderLabel = t(
        GENDER_OPTIONS.find((option) => option.value === person.gender)
          ?.labelKey ?? person.gender,
      )

      return {
        person,
        name: personDisplayName(person),
        roleLabel,
        isHead: family?.headPersonId === person.id,
        sectionName: section?.name ?? t('common.emDash'),
        genderLabel,
      }
    })
  }, [people, families, sections, t])

  const columns = useMemo((): ColumnDef<PersonRow, unknown>[] => {
    return [
      {
        id: 'name',
        header: t('people.columns.name'),
        accessorFn: (row) => row.name,
        cell: ({ row }) => row.original.name,
        size: 200,
      },
      {
        id: 'role',
        header: t('people.columns.role'),
        accessorFn: (row) => row.roleLabel,
        cell: ({ row }) => row.original.roleLabel,
        size: 120,
      },
      {
        id: 'isHead',
        header: t('people.columns.head'),
        accessorFn: (row) => (row.isHead ? t('common.yes') : t('common.no')),
        cell: ({ row }) =>
          row.original.isHead ? (
            <span className="inline-flex rounded-md bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              {t('common.yes')}
            </span>
          ) : (
            t('common.no')
          ),
        size: 80,
      },
      {
        id: 'section',
        header: t('people.columns.section'),
        accessorFn: (row) => row.sectionName,
        cell: ({ row }) => row.original.sectionName,
        size: 140,
      },
      {
        id: 'nationalId',
        header: t('people.columns.nationalId'),
        accessorFn: (row) => row.person.nationalId ?? '',
        cell: ({ row }) =>
          row.original.person.nationalId?.trim() || t('common.emDash'),
        size: 140,
      },
      {
        id: 'gender',
        header: t('people.columns.gender'),
        accessorFn: (row) => row.genderLabel,
        cell: ({ row }) => row.original.genderLabel,
        size: 100,
      },
      {
        id: 'actions',
        header: t('people.columns.actions'),
        enableSorting: false,
        enableHiding: false,
        meta: { excludeFromExport: true },
        cell: ({ row }) => (
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSheetMode('edit')
                setEditingPerson(row.original.person)
                setSheetOpen(true)
              }}
            >
              {t('common.edit')}
            </Button>
            <Button asChild type="button" variant="outline" size="sm">
              <Link to={ROUTES.familyDetail(row.original.person.familyId)}>
                {t('people.openFamily')}
              </Link>
            </Button>
          </div>
        ),
        size: 180,
      },
    ]
  }, [t])

  function getRowSearchText(row: PersonRow) {
    return [
      row.name,
      row.roleLabel,
      row.isHead ? t('common.yes') : t('common.no'),
      row.sectionName,
      row.person.nationalId,
      row.genderLabel,
      row.person.firstName,
      row.person.fatherName,
      row.person.lastName,
    ]
      .filter(Boolean)
      .join(' ')
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 text-start">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            {t('people.pageTitle')}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t('people.description')}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            disabled={families.length === 0}
            onClick={() => {
              setSheetMode('create')
              setEditingPerson(null)
              setSheetOpen(true)
            }}
          >
            <Plus data-icon="inline-start" />
            {t('people.add')}
          </Button>
          <Button asChild type="button" variant="outline">
            <Link to={ROUTES.families}>{t('people.manageFamilies')}</Link>
          </Button>
        </div>
      </div>

      {!isLoading && people.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border px-6 py-10 text-center">
          <UserRound className="mx-auto mb-3 size-8 text-muted-foreground" />
          <p className="text-sm font-medium">{t('people.emptyTitle')}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('people.emptyHint')}
            {camps.length === 0 ? t('people.emptyHintNeedSetup') : ''}
          </p>
        </div>
      ) : (
        <DataGrid
          data={rows}
          columns={columns}
          isLoading={isLoading}
          emptyMessage={t('people.emptyFiltered')}
          searchPlaceholder={t('people.searchPlaceholder')}
          getRowSearchText={getRowSearchText}
          exportFileName="people"
        />
      )}

      <PersonEditorSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        mode={sheetMode}
        person={editingPerson}
      />
    </div>
  )
}

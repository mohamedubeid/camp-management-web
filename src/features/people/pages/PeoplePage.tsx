import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { type ColumnDef } from '@tanstack/react-table'
import { Plus, UserRound, Pencil, Users } from 'lucide-react'

import { DataGrid } from '@/components/data-grid'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/common/PageHeader'
import {
  TableActionButton,
  TableActions,
} from '@/components/common/TableActions'
import {
  GenderBadge,
  HeadBadge,
  RoleBadge,
  SectionBadge,
} from '@/components/common/ValueBadges'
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
  sectionId: string | null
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
        sectionId: section?.id ?? family?.sectionId ?? null,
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
        meta: { isPrimary: true },
        cell: ({ row }) => (
          <span className="font-medium text-foreground">{row.original.name}</span>
        ),
        size: 200,
      },
      {
        id: 'role',
        header: t('people.columns.role'),
        accessorFn: (row) => row.roleLabel,
        cell: ({ row }) => (
          <RoleBadge role={row.original.person.familyRole}>
            {row.original.roleLabel}
          </RoleBadge>
        ),
        size: 120,
      },
      {
        id: 'isHead',
        header: t('people.columns.head'),
        accessorFn: (row) => (row.isHead ? t('common.yes') : t('common.no')),
        cell: ({ row }) =>
          row.original.isHead ? (
            <HeadBadge>{t('common.yes')}</HeadBadge>
          ) : (
            <span className="text-muted-foreground">{t('common.no')}</span>
          ),
        size: 80,
      },
      {
        id: 'section',
        header: t('people.columns.section'),
        accessorFn: (row) => row.sectionName,
        cell: ({ row }) => (
          <SectionBadge sectionId={row.original.sectionId}>
            {row.original.sectionName}
          </SectionBadge>
        ),
        size: 140,
      },
      {
        id: 'nationalId',
        header: t('people.columns.nationalId'),
        accessorFn: (row) => row.person.nationalId ?? '',
        cell: ({ row }) => (
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {row.original.person.nationalId?.trim() || t('common.emDash')}
          </span>
        ),
        size: 140,
      },
      {
        id: 'gender',
        header: t('people.columns.gender'),
        accessorFn: (row) => row.genderLabel,
        cell: ({ row }) => (
          <GenderBadge gender={row.original.person.gender}>
            {row.original.genderLabel}
          </GenderBadge>
        ),
        size: 100,
      },
      {
        id: 'actions',
        header: t('people.columns.actions'),
        enableSorting: false,
        enableHiding: false,
        meta: { excludeFromExport: true },
        cell: ({ row }) => (
          <TableActions>
            <TableActionButton
              type="button"
              tone="primary"
              onClick={() => {
                setSheetMode('edit')
                setEditingPerson(row.original.person)
                setSheetOpen(true)
              }}
            >
              <Pencil className="size-3.5" />
              {t('common.edit')}
            </TableActionButton>
            <TableActionButton asChild type="button" tone="default">
              <Link to={ROUTES.familyDetail(row.original.person.familyId)}>
                <Users className="size-3.5" />
                {t('people.openFamily')}
              </Link>
            </TableActionButton>
          </TableActions>
        ),
        size: 200,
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
    <div className="space-y-6 text-start">
      <PageHeader
        title={t('people.pageTitle')}
        description={t('people.description')}
        actions={
          <>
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
          </>
        }
      />

      {!isLoading && people.length === 0 ? (
        <EmptyState
          icon={UserRound}
          title={t('people.emptyTitle')}
          description={
            <>
              {t('people.emptyHint')}
              {camps.length === 0 ? t('people.emptyHintNeedSetup') : ''}
            </>
          }
        />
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

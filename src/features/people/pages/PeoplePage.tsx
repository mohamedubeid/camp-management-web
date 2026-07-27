import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { type ColumnDef } from '@tanstack/react-table'
import { UserRound } from 'lucide-react'

import { DataGrid } from '@/components/data-grid'
import { Button } from '@/components/ui/button'
import {
  FAMILY_ROLE_OPTIONS,
  GENDER_OPTIONS,
  personDisplayName,
} from '@/constants/demographics'
import { ROUTES } from '@/constants/routes'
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
  const { people, isLoading } = usePeople()
  const { families } = useFamilies()
  const { sections } = useSections()
  const { camps } = useCamps()

  const rows = useMemo((): PersonRow[] => {
    const sectionById = new Map(sections.map((section) => [section.id, section]))
    const familyById = new Map(families.map((family) => [family.id, family]))

    return people.map((person) => {
      const family = familyById.get(person.familyId)
      const section = family
        ? sectionById.get(family.sectionId)
        : undefined
      const roleLabel =
        FAMILY_ROLE_OPTIONS.find((option) => option.value === person.familyRole)
          ?.label ?? person.familyRole
      const genderLabel =
        GENDER_OPTIONS.find((option) => option.value === person.gender)
          ?.label ?? person.gender

      return {
        person,
        name: personDisplayName(person),
        roleLabel,
        isHead: family?.headPersonId === person.id,
        sectionName: section?.name ?? '—',
        genderLabel,
      }
    })
  }, [people, families, sections])

  const columns = useMemo((): ColumnDef<PersonRow, unknown>[] => {
    return [
      {
        id: 'name',
        header: 'Name',
        accessorFn: (row) => row.name,
        cell: ({ row }) => row.original.name,
        size: 200,
      },
      {
        id: 'role',
        header: 'Role',
        accessorFn: (row) => row.roleLabel,
        cell: ({ row }) => row.original.roleLabel,
        size: 120,
      },
      {
        id: 'isHead',
        header: 'Head',
        accessorFn: (row) => (row.isHead ? 'Yes' : 'No'),
        cell: ({ row }) =>
          row.original.isHead ? (
            <span className="inline-flex rounded-md bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              Yes
            </span>
          ) : (
            'No'
          ),
        size: 80,
      },
      {
        id: 'section',
        header: 'Section',
        accessorFn: (row) => row.sectionName,
        cell: ({ row }) => row.original.sectionName,
        size: 140,
      },
      {
        id: 'nationalId',
        header: 'National ID',
        accessorFn: (row) => row.person.nationalId ?? '',
        cell: ({ row }) => row.original.person.nationalId?.trim() || '—',
        size: 140,
      },
      {
        id: 'gender',
        header: 'Gender',
        accessorFn: (row) => row.genderLabel,
        cell: ({ row }) => row.original.genderLabel,
        size: 100,
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        enableHiding: false,
        meta: { excludeFromExport: true },
        cell: ({ row }) => (
          <Button asChild type="button" variant="outline" size="sm">
            <Link to={ROUTES.familyDetail(row.original.person.familyId)}>
              Open family
            </Link>
          </Button>
        ),
        size: 130,
      },
    ]
  }, [])

  function getRowSearchText(row: PersonRow) {
    return [
      row.name,
      row.roleLabel,
      row.isHead ? 'head yes' : 'no',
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
    <div className="mx-auto w-full max-w-6xl space-y-6 text-left">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">People</h1>
          <p className="text-sm text-muted-foreground">
            All registered people. Open a family to add or edit members.
          </p>
        </div>
        <Button asChild type="button">
          <Link to={ROUTES.families}>Manage families</Link>
        </Button>
      </div>

      {!isLoading && people.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border px-6 py-10 text-center">
          <UserRound className="mx-auto mb-3 size-8 text-muted-foreground" />
          <p className="text-sm font-medium">No people yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Create a family, then add members from the family page.
            {camps.length === 0
              ? ' Set up a camp and section in Settings first.'
              : ''}
          </p>
        </div>
      ) : (
        <DataGrid
          data={rows}
          columns={columns}
          isLoading={isLoading}
          emptyMessage="No people match your search."
          searchPlaceholder="Search name, role, section, national ID…"
          getRowSearchText={getRowSearchText}
          exportFileName="people"
        />
      )}
    </div>
  )
}

import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { type ColumnDef } from '@tanstack/react-table'
import { Plus, Users } from 'lucide-react'

import { useUiStore } from '@/app/store/ui-store'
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

function roleLabel(role: Person['familyRole'] | undefined) {
  if (!role) return '—'
  return (
    FAMILY_ROLE_OPTIONS.find((option) => option.value === role)?.label ?? role
  )
}

export function FamiliesPage() {
  const openCreateFamily = useUiStore((state) => state.openCreateFamily)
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
    const confirmed = window.confirm(
      'Soft-delete this family? Members stay in IndexedDB but the family will be hidden.',
    )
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
          sectionName: section?.name ?? '—',
          head,
          headName: head ? personDisplayName(head) : '—',
          headNationalId: head?.nationalId?.trim() || '—',
          headRole: roleLabel(head?.familyRole),
        }
      })
  }, [families, personById, sectionById, sectionFilter])

  const columns = useMemo((): ColumnDef<FamilyRow, unknown>[] => {
    return [
      {
        id: 'section',
        header: 'Section',
        accessorFn: (row) => row.sectionName,
        cell: ({ row }) => row.original.sectionName,
        size: 140,
      },
      {
        id: 'phone',
        header: 'Phone',
        accessorFn: (row) => row.family.phone ?? '',
        cell: ({ row }) => row.original.family.phone?.trim() || '—',
        size: 130,
      },
      {
        id: 'alternatePhone',
        header: 'Alt. phone',
        accessorFn: (row) => row.family.alternatePhone ?? '',
        cell: ({ row }) => row.original.family.alternatePhone?.trim() || '—',
        size: 130,
      },
      {
        id: 'headName',
        header: 'Head name',
        accessorFn: (row) => row.headName,
        cell: ({ row }) => row.original.headName,
        size: 180,
      },
      {
        id: 'headNationalId',
        header: 'Head national ID',
        accessorFn: (row) => row.headNationalId,
        cell: ({ row }) => row.original.headNationalId,
        size: 150,
      },
      {
        id: 'headRole',
        header: 'Head role',
        accessorFn: (row) => row.headRole,
        cell: ({ row }) => row.original.headRole,
        size: 120,
      },
      {
        id: 'notes',
        header: 'Notes',
        accessorFn: (row) => row.family.notes ?? '',
        cell: ({ row }) => row.original.family.notes?.trim() || '—',
        size: 160,
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        enableHiding: false,
        meta: { excludeFromExport: true },
        cell: ({ row }) => (
          <div className="flex gap-2">
            <Button asChild type="button" variant="outline" size="sm">
              <Link to={ROUTES.familyDetail(row.original.family.id)}>Open</Link>
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={isSaving}
              onClick={() => void handleDelete(row.original.family.id)}
            >
              Delete
            </Button>
          </div>
        ),
        size: 160,
      },
    ]
  }, [isSaving])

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
    <div className="mx-auto w-full max-w-6xl space-y-6 text-left">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Families</h1>
          <p className="text-sm text-muted-foreground">
            Register families in a section, then add people and set the head of
            household.
          </p>
        </div>
        <Button
          type="button"
          onClick={openCreateFamily}
          disabled={sections.length === 0}
        >
          <Plus data-icon="inline-start" />
          New family
        </Button>
      </div>

      {sections.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Create a camp and section first, then add families.{' '}
          <Link to={ROUTES.settings} className="underline">
            Go to Settings
          </Link>
        </p>
      ) : null}

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      {!isLoading && families.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border px-6 py-10 text-center">
          <Users className="mx-auto mb-3 size-8 text-muted-foreground" />
          <p className="text-sm font-medium">No families yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Add a family to start registering people.
          </p>
        </div>
      ) : (
        <DataGrid
          data={rows}
          columns={columns}
          isLoading={isLoading}
          emptyMessage="No families match your search or filters."
          searchPlaceholder="Search section, phone, head name, national ID…"
          getRowSearchText={getRowSearchText}
          exportFileName="families"
          toolbarExtra={
            <label className="flex items-center gap-2 text-sm">
              <span className="whitespace-nowrap font-medium">Section</span>
              <select
                className={`${selectClassName} w-auto min-w-40`}
                value={sectionFilter}
                onChange={(event) => setSectionFilter(event.target.value)}
              >
                <option value="">All sections</option>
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

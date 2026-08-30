import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { type ColumnDef } from '@tanstack/react-table'
import { Plus, UserRound, Pencil, Users, Eye } from 'lucide-react'

import { DataGrid } from '@/components/data-grid'
import { EmptyState } from '@/components/common/EmptyState'
import { OverflowText } from '@/components/common/OverflowText'
import { PageHeader } from '@/components/common/PageHeader'
import {
  TableActionButton,
  TableActions,
} from '@/components/common/TableActions'
import {
  GenderBadge,
  HeadBadge,
  MaritalBadge,
  RoleBadge,
  SectionBadge,
} from '@/components/common/ValueBadges'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  FAMILY_ROLE_OPTIONS,
  GENDER_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  personDisplayName,
} from '@/constants/demographics'
import { ROUTES } from '@/constants/routes'
import {
  ageFromBirthDate,
  formatAgeFromBirthDate,
} from '@/features/families/schemas/household.schema'
import { personFourPartName } from '@/features/reports/lib/family-column-catalog'
import { PersonEditorSheet } from '@/features/people/components/PersonEditorSheet'
import { PersonDetailsDialog } from '@/features/people/components/PersonDetailsDialog'
import { PersonExportSheet } from '@/features/people/components/PersonExportSheet'
import type { PersonExportContext } from '@/features/people/lib/person-column-catalog'
import {
  EMPTY_PERSON_FILTERS,
  matchesPersonFilters,
  PeopleFiltersPanel,
  personFiltersActive,
  type PersonFiltersState,
} from '@/features/people-query'
import { useAllPersonHealthLinks } from '@/hooks/useAllPersonHealthLinks'
import { useCamps } from '@/hooks/useCamps'
import { useFamilies } from '@/hooks/useFamilies'
import {
  useDisabilityTypes,
  useDiseases,
  useSpecialConditions,
} from '@/hooks/useLookups'
import { usePeople } from '@/hooks/usePeople'
import { useSections } from '@/hooks/useSections'
import { formatDateOnly } from '@/lib/utils'
import type { MaritalStatus, Person } from '@/types/entities'

/** Columns hidden by default; still available via the Columns picker. */
const PEOPLE_TABLE_HIDDEN_BY_DEFAULT = {
  role: false,
  isHead: false,
  camp: false,
  section: false,
  gender: false,
  birthDate: false,
  student: false,
  occupation: false,
  deceased: false,
  notes: false,
  healthNotes: false,
} as const

type PersonRow = {
  person: Person
  rowNo: number
  name: string
  roleLabel: string
  isHead: boolean
  headName: string
  headNationalId: string
  phone: string
  alternatePhone: string
  campId: string | null
  sectionId: string | null
  sectionName: string
  campName: string
  genderLabel: string
  maritalLabel: string
  maritalValue: MaritalStatus | null
  age: number | null
  ageLabel: string
  birthDateLabel: string
  hasLivingFather: boolean
  hasLivingMother: boolean
  diseaseIds: string[]
  disabilityIds: string[]
  conditionIds: string[]
  diseaseNames: string
  disabilityNames: string
  conditionNames: string
  hasDiseases: boolean
  hasDisabilities: boolean
  hasConditions: boolean
}

function YesNoBadge({
  value,
  yesLabel,
  noLabel,
}: {
  value: boolean
  yesLabel: string
  noLabel: string
}) {
  return value ? (
    <Badge variant="success">{yesLabel}</Badge>
  ) : (
    <Badge variant="muted">{noLabel}</Badge>
  )
}

function joinLookupNames(
  ids: string[] | undefined,
  nameById: Map<string, string>,
) {
  if (!ids?.length) return ''
  return ids
    .map((id) => nameById.get(id))
    .filter(Boolean)
    .join(', ')
}

export function PeoplePage() {
  const { t, i18n } = useTranslation()
  const { people, isLoading: peopleLoading } = usePeople()
  const { families } = useFamilies()
  const { sections } = useSections()
  const { camps } = useCamps()
  const { diseases } = useDiseases()
  const { disabilityTypes } = useDisabilityTypes()
  const { specialConditions } = useSpecialConditions()
  const {
    diseaseIdsByPerson,
    disabilityIdsByPerson,
    conditionIdsByPerson,
    isLoading: healthLinksLoading,
  } = useAllPersonHealthLinks()
  const [sheetOpen, setSheetOpen] = useState(false)
  const [sheetMode, setSheetMode] = useState<'create' | 'edit'>('create')
  const [editingPerson, setEditingPerson] = useState<Person | null>(null)
  const [exportOpen, setExportOpen] = useState(false)
  const [exportContexts, setExportContexts] = useState<PersonExportContext[]>(
    [],
  )
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [detailsPerson, setDetailsPerson] = useState<PersonRow | null>(null)
  const [filters, setFilters] = useState<PersonFiltersState>(EMPTY_PERSON_FILTERS)

  const isLoading = peopleLoading || healthLinksLoading
  const filtersActive = personFiltersActive(filters)

  const rows = useMemo((): PersonRow[] => {
    const sectionById = new Map(sections.map((section) => [section.id, section]))
    const campById = new Map(camps.map((camp) => [camp.id, camp]))
    const familyById = new Map(families.map((family) => [family.id, family]))
    const personById = new Map(people.map((person) => [person.id, person]))
    const diseaseNameById = new Map(diseases.map((row) => [row.id, row.name]))
    const disabilityNameById = new Map(
      disabilityTypes.map((row) => [row.id, row.name]),
    )
    const conditionNameById = new Map(
      specialConditions.map((row) => [row.id, row.name]),
    )

    const parentsByFamilyId = new Map<
      string,
      { hasLivingFather: boolean; hasLivingMother: boolean }
    >()
    for (const member of people) {
      let parents = parentsByFamilyId.get(member.familyId)
      if (!parents) {
        parents = { hasLivingFather: false, hasLivingMother: false }
        parentsByFamilyId.set(member.familyId, parents)
      }
      if (member.isDeceased) continue
      if (member.familyRole === 'HUSBAND') parents.hasLivingFather = true
      if (member.familyRole === 'WIFE') parents.hasLivingMother = true
    }

    const built = people.map((person) => {
      const family = familyById.get(person.familyId)
      const section = family
        ? sectionById.get(family.sectionId)
        : undefined
      const camp = section ? campById.get(section.campId) : undefined
      const roleLabel = t(
        FAMILY_ROLE_OPTIONS.find((option) => option.value === person.familyRole)
          ?.labelKey ?? person.familyRole,
      )
      const genderLabel = t(
        GENDER_OPTIONS.find((option) => option.value === person.gender)
          ?.labelKey ?? person.gender,
      )
      const maritalValue = person.maritalStatus ?? null
      const maritalLabel = maritalValue
        ? t(
            MARITAL_STATUS_OPTIONS.find(
              (option) => option.value === maritalValue,
            )?.labelKey ?? maritalValue,
          )
        : t('common.emDash')

      const diseaseIds = diseaseIdsByPerson.get(person.id) ?? []
      const disabilityIds = disabilityIdsByPerson.get(person.id) ?? []
      const conditionIds = conditionIdsByPerson.get(person.id) ?? []
      const diseaseNames = joinLookupNames(diseaseIds, diseaseNameById)
      const disabilityNames = joinLookupNames(
        disabilityIds,
        disabilityNameById,
      )
      const conditionNames = joinLookupNames(conditionIds, conditionNameById)
      const age = ageFromBirthDate(person.birthDate ?? undefined)
      const name = personDisplayName(person)
      const isHead = family?.headPersonId === person.id
      const head = family?.headPersonId
        ? personById.get(family.headPersonId)
        : undefined
      const sectionId = section?.id ?? family?.sectionId ?? null
      const campId = camp?.id ?? section?.campId ?? null
      const parents = parentsByFamilyId.get(person.familyId) ?? {
        hasLivingFather: false,
        hasLivingMother: false,
      }

      return {
        person,
        rowNo: 0,
        name,
        roleLabel,
        isHead,
        headName: head ? personFourPartName(head) : t('common.emDash'),
        headNationalId: head?.nationalId?.trim() || t('common.emDash'),
        phone: family?.phone?.trim() || t('common.emDash'),
        alternatePhone: family?.alternatePhone?.trim() || t('common.emDash'),
        campId,
        sectionId,
        sectionName: section?.name ?? t('common.emDash'),
        campName: camp?.name ?? t('common.emDash'),
        genderLabel,
        maritalLabel,
        maritalValue,
        age,
        ageLabel:
          formatAgeFromBirthDate(person.birthDate ?? undefined, t) ||
          t('common.emDash'),
        birthDateLabel:
          formatDateOnly(person.birthDate, i18n.language) || t('common.emDash'),
        hasLivingFather: parents.hasLivingFather,
        hasLivingMother: parents.hasLivingMother,
        diseaseIds,
        disabilityIds,
        conditionIds,
        diseaseNames,
        disabilityNames,
        conditionNames,
        hasDiseases: diseaseIds.length > 0,
        hasDisabilities: disabilityIds.length > 0,
        hasConditions: conditionIds.length > 0,
      }
    })

    return built
      .filter((row) =>
        matchesPersonFilters(
          {
            person: row.person,
            name: row.name,
            isHead: row.isHead,
            campId: row.campId,
            sectionId: row.sectionId,
            age: row.age,
            hasLivingFather: row.hasLivingFather,
            hasLivingMother: row.hasLivingMother,
            diseaseIds: row.diseaseIds,
            disabilityIds: row.disabilityIds,
            conditionIds: row.conditionIds,
          },
          filters,
        ),
      )
      .map((row, index) => ({ ...row, rowNo: index + 1 }))
  }, [
    camps,
    conditionIdsByPerson,
    disabilityIdsByPerson,
    disabilityTypes,
    diseaseIdsByPerson,
    diseases,
    families,
    filters,
    i18n.language,
    people,
    sections,
    specialConditions,
    t,
  ])

  const columns = useMemo((): ColumnDef<PersonRow, unknown>[] => {
    const yes = t('common.yes')
    const no = t('common.no')
    const dash = t('common.emDash')

    return [
      {
        id: 'rowNo',
        header: t('people.columns.rowNo'),
        accessorFn: (row) => row.rowNo,
        enableSorting: false,
        meta: { hideOnCard: true },
        cell: ({ row }) => (
          <span className="tabular-nums text-muted-foreground">
            {row.original.rowNo}
          </span>
        ),
        size: 56,
      },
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
        accessorFn: (row) => (row.isHead ? yes : no),
        cell: ({ row }) =>
          row.original.isHead ? (
            <HeadBadge>{yes}</HeadBadge>
          ) : (
            <span className="text-muted-foreground">{no}</span>
          ),
        size: 80,
      },
      {
        id: 'headName',
        header: t('people.columns.headName'),
        accessorFn: (row) => row.headName,
        cell: ({ row }) => row.original.headName,
        size: 180,
      },
      {
        id: 'headNationalId',
        header: t('people.columns.headNationalId'),
        accessorFn: (row) => row.headNationalId,
        cell: ({ row }) => (
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {row.original.headNationalId}
          </span>
        ),
        size: 150,
      },
      {
        id: 'phone',
        header: t('people.columns.phone'),
        accessorFn: (row) => row.phone,
        cell: ({ row }) => (
          <span className="tabular-nums">{row.original.phone}</span>
        ),
        size: 130,
      },
      {
        id: 'alternatePhone',
        header: t('people.columns.alternatePhone'),
        accessorFn: (row) => row.alternatePhone,
        cell: ({ row }) => (
          <span className="tabular-nums text-muted-foreground">
            {row.original.alternatePhone}
          </span>
        ),
        size: 130,
      },
      {
        id: 'camp',
        header: t('people.columns.camp'),
        accessorFn: (row) => row.campName,
        cell: ({ row }) => row.original.campName,
        size: 140,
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
            {row.original.person.nationalId?.trim() || dash}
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
        id: 'birthDate',
        header: t('people.columns.birthDate'),
        accessorFn: (row) => row.birthDateLabel,
        cell: ({ row }) => (
          <span className="tabular-nums text-muted-foreground">
            {row.original.birthDateLabel}
          </span>
        ),
        size: 120,
      },
      {
        id: 'age',
        header: t('people.columns.age'),
        accessorFn: (row) => row.age ?? '',
        cell: ({ row }) => (
          <span className="tabular-nums">{row.original.ageLabel}</span>
        ),
        size: 90,
      },
      {
        id: 'maritalStatus',
        header: t('people.columns.maritalStatus'),
        accessorFn: (row) => row.maritalLabel,
        cell: ({ row }) =>
          row.original.maritalValue ? (
            <MaritalBadge status={row.original.maritalValue}>
              {row.original.maritalLabel}
            </MaritalBadge>
          ) : (
            <span className="text-muted-foreground">{dash}</span>
          ),
        size: 120,
      },
      {
        id: 'occupation',
        header: t('people.columns.occupation'),
        accessorFn: (row) => row.person.occupation?.trim() || '',
        cell: ({ row }) =>
          row.original.person.occupation?.trim() || (
            <span className="text-muted-foreground">{dash}</span>
          ),
        size: 130,
      },
      {
        id: 'student',
        header: t('people.columns.student'),
        accessorFn: (row) => (row.person.student ? yes : no),
        cell: ({ row }) => (
          <YesNoBadge
            value={row.original.person.student}
            yesLabel={yes}
            noLabel={no}
          />
        ),
        size: 90,
      },
      {
        id: 'pregnant',
        header: t('people.columns.pregnant'),
        accessorFn: (row) => (row.person.isPregnant ? yes : no),
        cell: ({ row }) => (
          <YesNoBadge
            value={row.original.person.isPregnant}
            yesLabel={yes}
            noLabel={no}
          />
        ),
        size: 90,
      },
      {
        id: 'breastfeeding',
        header: t('people.columns.breastfeeding'),
        accessorFn: (row) => (row.person.isBreastfeeding ? yes : no),
        cell: ({ row }) => (
          <YesNoBadge
            value={row.original.person.isBreastfeeding}
            yesLabel={yes}
            noLabel={no}
          />
        ),
        size: 110,
      },
      {
        id: 'deceased',
        header: t('people.columns.deceased'),
        accessorFn: (row) => (row.person.isDeceased ? yes : no),
        cell: ({ row }) =>
          row.original.person.isDeceased ? (
            <Badge variant="destructive">{yes}</Badge>
          ) : (
            <Badge variant="muted">{no}</Badge>
          ),
        size: 90,
      },
      {
        id: 'diseases',
        header: t('people.columns.diseases'),
        accessorFn: (row) => row.diseaseNames,
        cell: ({ row }) => (
          <OverflowText
            text={row.original.diseaseNames}
            emptyFallback={
              <span className="text-muted-foreground">{dash}</span>
            }
          />
        ),
        size: 180,
      },
      {
        id: 'disabilities',
        header: t('people.columns.disabilities'),
        accessorFn: (row) => row.disabilityNames,
        cell: ({ row }) => (
          <OverflowText
            text={row.original.disabilityNames}
            emptyFallback={
              <span className="text-muted-foreground">{dash}</span>
            }
          />
        ),
        size: 160,
      },
      {
        id: 'specialConditions',
        header: t('people.columns.specialConditions'),
        accessorFn: (row) => row.conditionNames,
        cell: ({ row }) => (
          <OverflowText
            text={row.original.conditionNames}
            emptyFallback={
              <span className="text-muted-foreground">{dash}</span>
            }
          />
        ),
        size: 160,
      },
      {
        id: 'healthNotes',
        header: t('people.columns.healthNotes'),
        accessorFn: (row) => row.person.healthNotes?.trim() || '',
        meta: { hideOnCard: true },
        cell: ({ row }) => (
          <OverflowText
            text={row.original.person.healthNotes ?? ''}
            className="text-muted-foreground"
            emptyFallback={
              <span className="text-muted-foreground">{dash}</span>
            }
          />
        ),
        size: 160,
      },
      {
        id: 'notes',
        header: t('people.columns.notes'),
        accessorFn: (row) => row.person.notes?.trim() || '',
        meta: { hideOnCard: true },
        cell: ({ row }) => (
          <OverflowText
            text={row.original.person.notes ?? ''}
            className="text-muted-foreground"
            emptyFallback={
              <span className="text-muted-foreground">{dash}</span>
            }
          />
        ),
        size: 140,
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
                setDetailsPerson(row.original)
                setDetailsOpen(true)
              }}
            >
              <Eye className="size-3.5" />
              {t('people.open')}
            </TableActionButton>
            <TableActionButton
              type="button"
              tone="warning"
              onClick={() => {
                setSheetMode('edit')
                setEditingPerson(row.original.person)
                setSheetOpen(true)
              }}
            >
              <Pencil className="size-3.5" />
              {t('common.edit')}
            </TableActionButton>
            <TableActionButton asChild type="button" tone="success">
              <Link to={ROUTES.familyDetail(row.original.person.familyId)}>
                <Users className="size-3.5" />
                {t('people.openFamily')}
              </Link>
            </TableActionButton>
          </TableActions>
        ),
        size: 340,
      },
    ]
  }, [t])

  function toExportContext(row: PersonRow, index: number): PersonExportContext {
    return {
      person: row.person,
      rowIndex: index + 1,
      isHead: row.isHead,
      headName: row.headName === t('common.emDash') ? '' : row.headName,
      headNationalId:
        row.headNationalId === t('common.emDash') ? '' : row.headNationalId,
      phone: row.phone === t('common.emDash') ? '' : row.phone,
      alternatePhone:
        row.alternatePhone === t('common.emDash') ? '' : row.alternatePhone,
      campName: row.campName === t('common.emDash') ? '' : row.campName,
      sectionName: row.sectionName === t('common.emDash') ? '' : row.sectionName,
      diseaseNames: row.diseaseNames,
      disabilityNames: row.disabilityNames,
      conditionNames: row.conditionNames,
    }
  }

  function handleRequestExport(filteredRows: PersonRow[]) {
    setExportContexts(filteredRows.map(toExportContext))
    setExportOpen(true)
  }

  return (
    <div className="space-y-6 text-start">
      <PageHeader
        title={t('people.pageTitle')}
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
        <>
          <PeopleFiltersPanel
            filters={filters}
            onChange={setFilters}
            onReset={() => setFilters(EMPTY_PERSON_FILTERS)}
            camps={camps}
            sections={sections}
            diseases={diseases}
            disabilityTypes={disabilityTypes}
            specialConditions={specialConditions}
          />

          <DataGrid
            data={rows}
            columns={columns}
            isLoading={isLoading}
            emptyMessage={
              filtersActive
                ? t('people.emptyFiltered')
                : t('people.emptyFiltered')
            }
            enableSearch={false}
            exportFileName="people"
            onExportClick={handleRequestExport}
            pageSize={25}
            initialColumnVisibility={PEOPLE_TABLE_HIDDEN_BY_DEFAULT}
            columnVisibilityKey="people"
          />
        </>
      )}

      <PersonExportSheet
        open={exportOpen}
        onOpenChange={setExportOpen}
        contexts={exportContexts}
        fileName="people"
      />

      <PersonDetailsDialog
        open={detailsOpen}
        onOpenChange={(open) => {
          setDetailsOpen(open)
          if (!open) setDetailsPerson(null)
        }}
        person={detailsPerson}
        onEdit={(person) => {
          setSheetMode('edit')
          setEditingPerson(person)
          setSheetOpen(true)
        }}
      />

      <PersonEditorSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        mode={sheetMode}
        person={editingPerson}
      />
    </div>
  )
}

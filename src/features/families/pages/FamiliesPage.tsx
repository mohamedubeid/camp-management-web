import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { type ColumnDef } from '@tanstack/react-table'
import { Archive, Eye, Pencil, Plus, Users } from 'lucide-react'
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
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  GENDER_OPTIONS,
  MARITAL_STATUS_OPTIONS,
} from '@/constants/demographics'
import { ROUTES } from '@/constants/routes'
import {
  EMPTY_FAMILY_FILTERS,
  FamilyFiltersPanel,
  activeYesMemberCriteriaFromState,
  filtersStateToFamilyFilters,
  formatMemberNames,
  matchesFamilyFilters,
  type FamilyFiltersState,
} from '@/features/family-query'
import { FamilyExportSheet } from '@/features/families/components/FamilyExportSheet'
import { FamilyDetailsDialog } from '@/features/families/components/FamilyDetailsDialog'
import {
  personFourPartName,
  type FamilyReportContext,
} from '@/features/reports/lib/family-column-catalog'
import { useFamilies } from '@/hooks/useFamilies'
import { useFamilyReportContexts } from '@/hooks/useFamilyReportContexts'
import { useCities, useGovernorates } from '@/hooks/useLookups'
import { useSections } from '@/hooks/useSections'
import { translateMessage } from '@/lib/i18n'
import type { Gender, MaritalStatus } from '@/types/entities'

/** Columns hidden by default; still available via the Columns picker. */
const FAMILIES_TABLE_HIDDEN_BY_DEFAULT = {
  headMaritalStatus: false,
  city: false,
  governorate: false,
  headGender: false,
  childrenCount: false,
  maleCount: false,
  femaleCount: false,
  hasElderly: false,
  hasChildren: false,
  pregnantOrBreastfeeding: false,
  hasDisability: false,
  hasChronicDisease: false,
  womanHeaded: false,
} as const

type FamilyRow = FamilyReportContext & {
  rowNo: number
  headName: string
  headNationalId: string
  wifeName: string
  wifeNationalId: string
  headGenderLabel: string
  headGenderValue: Gender | null
  headMaritalLabel: string
  headMaritalValue: MaritalStatus | null
  sectionName: string
  governorateName: string
  cityNameLabel: string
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

function YesNoBadge({ value, yesLabel, noLabel }: {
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

function MemberCriterionCell({
  value,
  names,
  yesLabel,
  noLabel,
}: {
  value: boolean
  names: string
  yesLabel: string
  noLabel: string
}) {
  return (
    <div className="space-y-1">
      <YesNoBadge value={value} yesLabel={yesLabel} noLabel={noLabel} />
      {names ? (
        <p className="text-xs leading-snug text-foreground/80">{names}</p>
      ) : null}
    </div>
  )
}

export function FamiliesPage() {
  const { t } = useTranslation()
  const { contexts, isLoading: contextsLoading } = useFamilyReportContexts()
  const { sections } = useSections()
  const { governorates } = useGovernorates()
  const { cities } = useCities()
  const { error, isSaving, deleteFamily } = useFamilies()
  const [filters, setFilters] = useState<FamilyFiltersState>(EMPTY_FAMILY_FILTERS)
  const [exportOpen, setExportOpen] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [detailsContext, setDetailsContext] =
    useState<FamilyReportContext | null>(null)

  const activeFilters = useMemo(
    () => filtersStateToFamilyFilters(filters),
    [filters],
  )

  const filtersActive = activeFilters.length > 0
  const isLoading = contextsLoading
  const forceVisibleColumns = useMemo(() => {
    const active = new Set(activeYesMemberCriteriaFromState(filters))
    const ids: string[] = []
    if (active.has('hasDisability')) ids.push('hasDisability')
    if (active.has('hasChronicDisease')) ids.push('hasChronicDisease')
    if (active.has('hasPregnantOrBreastfeeding')) {
      ids.push('pregnantOrBreastfeeding')
    }
    if (active.has('isWomanHeaded')) ids.push('womanHeaded')
    if (active.has('hasElderly')) ids.push('hasElderly')
    if (active.has('hasChildren')) ids.push('hasChildren')
    return ids
  }, [filters])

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
    return contexts
      .filter((ctx) => matchesFamilyFilters(ctx, activeFilters))
      .map((ctx, index) => ({
        ...ctx,
        rowNo: index + 1,
        headName: ctx.head
          ? personFourPartName(ctx.head)
          : t('common.emDash'),
        headNationalId: ctx.head?.nationalId?.trim() || t('common.emDash'),
        wifeName: ctx.wife
          ? personFourPartName(ctx.wife)
          : t('common.emDash'),
        wifeNationalId: ctx.wife?.nationalId?.trim() || t('common.emDash'),
        headGenderLabel: genderLabel(t, ctx.head?.gender),
        headGenderValue: ctx.head?.gender ?? null,
        headMaritalLabel: maritalLabel(t, ctx.head?.maritalStatus),
        headMaritalValue: ctx.head?.maritalStatus ?? null,
        sectionName: ctx.section?.name ?? t('common.emDash'),
        governorateName: ctx.governorate?.name ?? t('common.emDash'),
        cityNameLabel: ctx.cityName?.trim() || t('common.emDash'),
      }))
  }, [activeFilters, contexts, t])

  const columns = useMemo((): ColumnDef<FamilyRow, unknown>[] => {
    return [
      {
        id: 'rowNo',
        header: '#',
        accessorFn: (row) => row.rowNo,
        enableSorting: false,
        meta: { hideOnCard: true },
        cell: ({ row }) => (
          <span className="tabular-nums text-muted-foreground">
            {row.original.rowNo}
          </span>
        ),
        size: 48,
      },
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
        id: 'wifeName',
        header: t('families.columns.wifeName'),
        accessorFn: (row) => row.wifeName,
        cell: ({ row }) => row.original.wifeName,
        size: 180,
      },
      {
        id: 'wifeNationalId',
        header: t('families.columns.wifeNationalId'),
        accessorFn: (row) => row.wifeNationalId,
        cell: ({ row }) => (
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {row.original.wifeNationalId}
          </span>
        ),
        size: 150,
      },
      {
        id: 'headGender',
        header: t('families.columns.headGender'),
        accessorFn: (row) => row.headGenderLabel,
        cell: ({ row }) => (
          <GenderBadge gender={row.original.headGenderValue}>
            {row.original.headGenderLabel}
          </GenderBadge>
        ),
        size: 100,
      },
      {
        id: 'headMaritalStatus',
        header: t('families.columns.headMaritalStatus'),
        accessorFn: (row) => row.headMaritalLabel,
        cell: ({ row }) => (
          <MaritalBadge status={row.original.headMaritalValue}>
            {row.original.headMaritalLabel}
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
        id: 'governorate',
        header: t('reports.columns.governorate'),
        accessorFn: (row) => row.governorateName,
        cell: ({ row }) => row.original.governorateName,
        size: 120,
      },
      {
        id: 'city',
        header: t('reports.columns.city'),
        accessorFn: (row) => row.cityNameLabel,
        cell: ({ row }) => row.original.cityNameLabel,
        size: 120,
      },
      {
        id: 'memberCount',
        header: t('families.columns.memberCount'),
        accessorFn: (row) => row.familySize,
        cell: ({ row }) => <CountBadge>{row.original.familySize}</CountBadge>,
        size: 88,
      },
      {
        id: 'maleCount',
        header: t('families.columns.maleCount'),
        accessorFn: (row) => row.maleCount,
        cell: ({ row }) => (
          <CountBadge tone="male">{row.original.maleCount}</CountBadge>
        ),
        size: 80,
      },
      {
        id: 'femaleCount',
        header: t('families.columns.femaleCount'),
        accessorFn: (row) => row.femaleCount,
        cell: ({ row }) => (
          <CountBadge tone="female">{row.original.femaleCount}</CountBadge>
        ),
        size: 80,
      },
      {
        id: 'childrenCount',
        header: t('families.columns.childrenCount'),
        accessorFn: (row) => row.childrenCount,
        cell: ({ row }) => (
          <CountBadge>{row.original.childrenCount}</CountBadge>
        ),
        size: 90,
      },
      {
        id: 'hasDisability',
        header: t('families.columns.hasDisability'),
        accessorFn: (row) =>
          [
            row.hasDisability ? t('common.yes') : t('common.no'),
            formatMemberNames(row.disabilityMembers),
          ]
            .filter(Boolean)
            .join(' '),
        cell: ({ row }) => (
          <MemberCriterionCell
            value={row.original.hasDisability}
            names={formatMemberNames(row.original.disabilityMembers)}
            yesLabel={t('common.yes')}
            noLabel={t('common.no')}
          />
        ),
        size: 180,
      },
      {
        id: 'hasChronicDisease',
        header: t('families.columns.hasChronicDisease'),
        accessorFn: (row) =>
          [
            row.hasChronicDisease ? t('common.yes') : t('common.no'),
            formatMemberNames(row.chronicDiseaseMembers),
          ]
            .filter(Boolean)
            .join(' '),
        cell: ({ row }) => (
          <MemberCriterionCell
            value={row.original.hasChronicDisease}
            names={formatMemberNames(row.original.chronicDiseaseMembers)}
            yesLabel={t('common.yes')}
            noLabel={t('common.no')}
          />
        ),
        size: 190,
      },
      {
        id: 'pregnantOrBreastfeeding',
        header: t('families.columns.pregnantOrBreastfeeding'),
        accessorFn: (row) =>
          [
            row.hasPregnantOrBreastfeeding ? t('common.yes') : t('common.no'),
            formatMemberNames(row.pregnantOrBreastfeedingMembers),
          ]
            .filter(Boolean)
            .join(' '),
        cell: ({ row }) => (
          <MemberCriterionCell
            value={row.original.hasPregnantOrBreastfeeding}
            names={formatMemberNames(row.original.pregnantOrBreastfeedingMembers)}
            yesLabel={t('common.yes')}
            noLabel={t('common.no')}
          />
        ),
        size: 200,
      },
      {
        id: 'womanHeaded',
        header: t('families.columns.womanHeaded'),
        accessorFn: (row) =>
          [
            row.isWomanHeaded ? t('common.yes') : t('common.no'),
            formatMemberNames(row.womanHeadedMembers),
          ]
            .filter(Boolean)
            .join(' '),
        cell: ({ row }) => (
          <MemberCriterionCell
            value={row.original.isWomanHeaded}
            names={formatMemberNames(row.original.womanHeadedMembers)}
            yesLabel={t('common.yes')}
            noLabel={t('common.no')}
          />
        ),
        size: 180,
      },
      {
        id: 'hasElderly',
        header: t('families.columns.hasElderly'),
        accessorFn: (row) =>
          [
            row.hasElderly ? t('common.yes') : t('common.no'),
            formatMemberNames(row.elderlyMembers),
          ]
            .filter(Boolean)
            .join(' '),
        cell: ({ row }) => (
          <MemberCriterionCell
            value={row.original.hasElderly}
            names={formatMemberNames(row.original.elderlyMembers)}
            yesLabel={t('common.yes')}
            noLabel={t('common.no')}
          />
        ),
        size: 180,
      },
      {
        id: 'hasChildren',
        header: t('families.columns.hasChildren'),
        accessorFn: (row) =>
          [
            row.hasChildren ? t('common.yes') : t('common.no'),
            formatMemberNames(row.childMembers),
          ]
            .filter(Boolean)
            .join(' '),
        cell: ({ row }) => (
          <MemberCriterionCell
            value={row.original.hasChildren}
            names={formatMemberNames(row.original.childMembers)}
            yesLabel={t('common.yes')}
            noLabel={t('common.no')}
          />
        ),
        size: 180,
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
              onClick={() => {
                setDetailsContext(row.original)
                setDetailsOpen(true)
              }}
            >
              <Eye className="size-3.5" />
              {t('families.open')}
            </TableActionButton>
            <TableActionButton asChild type="button" tone="warning">
              <Link to={ROUTES.familyDetail(row.original.family.id)}>
                <Pencil className="size-3.5" />
                {t('common.edit')}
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
        size: 260,
      },
    ]
  }, [isSaving, t])

  return (
    <div className="space-y-6 text-start">
      <PageHeader
        title={t('families.pageTitle')}
        badge={
          !isLoading ? (
            <Badge variant="muted">
              {t('families.familyCount', { count: contexts.length })}
            </Badge>
          ) : null
        }
        actions={
          <Button asChild type="button" disabled={sections.length === 0}>
            <Link to={ROUTES.familyNew}>
              <Plus data-icon="inline-start" />
              {t('nav.newFamily')}
            </Link>
          </Button>
        }
      />

      {error ? (
        <p className="text-sm text-destructive">
          {translateMessage(t, error)}
        </p>
      ) : null}

      {!isLoading && contexts.length === 0 ? (
        <EmptyState
          icon={Users}
          title={t('families.emptyTitle')}
          description={t('families.emptyHint')}
          action={
            sections.length > 0 ? (
              <Button asChild type="button">
                <Link to={ROUTES.familyNew}>
                  <Plus data-icon="inline-start" />
                  {t('nav.newFamily')}
                </Link>
              </Button>
            ) : null
          }
        />
      ) : (
        <>
          <FamilyFiltersPanel
            filters={filters}
            onChange={setFilters}
            onReset={() => setFilters(EMPTY_FAMILY_FILTERS)}
            showCampFilter={false}
            sections={sections}
            governorates={governorates}
            cities={cities}
            titleKey="families.filtersTitle"
            resetKey="families.clearFilters"
            showMoreKey="families.filtersShowMore"
            showLessKey="families.filtersShowLess"
          />

          <DataGrid
            data={rows}
            columns={columns}
            isLoading={isLoading}
            emptyMessage={
              filtersActive
                ? t('families.emptyFiltered')
                : t('families.emptyFiltered')
            }
            enableSearch={false}
            exportFileName="families"
            onExportClick={() => setExportOpen(true)}
            pageSize={25}
            initialColumnVisibility={FAMILIES_TABLE_HIDDEN_BY_DEFAULT}
            columnVisibilityKey="families"
            forceVisibleColumns={forceVisibleColumns}
          />

          <FamilyExportSheet
            open={exportOpen}
            onOpenChange={setExportOpen}
            contexts={rows}
            fileName="families"
          />

          <FamilyDetailsDialog
            open={detailsOpen}
            onOpenChange={(open) => {
              setDetailsOpen(open)
              if (!open) setDetailsContext(null)
            }}
            context={detailsContext}
          />
        </>
      )}
    </div>
  )
}

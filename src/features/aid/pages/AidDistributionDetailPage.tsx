import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { type ColumnDef } from '@tanstack/react-table'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  CheckCheck,
  Download,
  Pencil,
  Printer,
  Trash2,
  UserPlus,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { DataGrid } from '@/components/data-grid'
import { confirm } from '@/components/confirm-dialog'
import { BackLink } from '@/components/common/BackLink'
import { EmptyState } from '@/components/common/EmptyState'
import {
  TableActionButton,
  TableActions,
} from '@/components/common/TableActions'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { DateInput } from '@/components/forms/DateInput'
import {
  fieldClassName,
  filterFieldClassName,
  filterSelectClassName,
} from '@/components/forms/field-styles'
import { personDisplayName } from '@/constants/demographics'
import { ROUTES } from '@/constants/routes'
import { AddFamiliesSheet } from '@/features/aid/components/AddFamiliesSheet'
import {
  EMPTY_FAMILY_FILTERS,
  MATCHING_MEMBER_NAME_COLUMNS,
  ageFiltersActiveFromState,
  ageMatchColumnLabel,
  allMatchingMemberSearchText,
  formatAgeMatchedMembers,
  matchingMemberNameFields,
  type FamilyFiltersState,
  type MatchingMemberNameFields,
} from '@/features/family-query'
import {
  AID_DISTRIBUTION_STATUSES,
  AID_DISTRIBUTION_TYPES,
  AID_ENTRY_STATUSES,
  aidTypeLabelKey,
} from '@/features/aid/constants'
import { useAuthStore } from '@/app/store/auth-store'
import { useAidDistribution } from '@/hooks/useAidDistributions'
import { useFamilyReportContexts } from '@/hooks/useFamilyReportContexts'
import { exportRowsToXlsx } from '@/lib/export/xlsx'
import { formatDateOnly, formatDateTime } from '@/lib/utils'
import { reportService } from '@/services/report.service'
import type {
  AidDistributionStatus,
  AidDistributionType,
  AidDistributionFamily,
  AidEntryStatus,
} from '@/types/entities'
import type { FamilyReportContext } from '@/features/reports/lib/family-column-catalog'

const MATCH_FILTERS_STORAGE_PREFIX = 'aid-match-filters:'

function loadStoredMatchFilters(
  distributionId: string | undefined,
): FamilyFiltersState {
  if (!distributionId || typeof sessionStorage === 'undefined') {
    return EMPTY_FAMILY_FILTERS
  }
  try {
    const raw = sessionStorage.getItem(
      `${MATCH_FILTERS_STORAGE_PREFIX}${distributionId}`,
    )
    if (!raw) return EMPTY_FAMILY_FILTERS
    const parsed = JSON.parse(raw) as Partial<FamilyFiltersState>
    return { ...EMPTY_FAMILY_FILTERS, ...parsed }
  } catch {
    return EMPTY_FAMILY_FILTERS
  }
}

type EntryRow = {
  entry: AidDistributionFamily
  headName: string
  headNationalId: string
  phone: string
  sectionName: string
  familySize: number
  isArchived: boolean
  memberSearchText: string
  ageMatchNames: string
} & MatchingMemberNameFields

export function AidDistributionDetailPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { distributionId } = useParams<{ distributionId: string }>()
  const session = useAuthStore((state) => state.session)
  const { contexts } = useFamilyReportContexts()
  const {
    distribution,
    entries,
    isLoading,
    update,
    softDelete,
    addFamilies,
    removeEntry,
    setEntryStatus,
    updateEntryNotes,
    isSaving,
  } = useAidDistribution(distributionId)

  const [editingHeader, setEditingHeader] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [selected, setSelected] = useState<Set<string>>(() => new Set())
  const [addFilters, setAddFilters] = useState<FamilyFiltersState>(() =>
    loadStoredMatchFilters(distributionId),
  )
  const [matchFilters, setMatchFilters] = useState<FamilyFiltersState>(() =>
    loadStoredMatchFilters(distributionId),
  )
  const [name, setName] = useState('')
  const [type, setType] = useState<AidDistributionType>('FOOD')
  const [status, setStatus] = useState<AidDistributionStatus>('OPEN')
  const [distributionDate, setDistributionDate] = useState('')
  const [notes, setNotes] = useState('')

  useEffect(() => {
    const stored = loadStoredMatchFilters(distributionId)
    setAddFilters(stored)
    setMatchFilters(stored)
  }, [distributionId])

  useEffect(() => {
    if (!distributionId) return
    sessionStorage.setItem(
      `${MATCH_FILTERS_STORAGE_PREFIX}${distributionId}`,
      JSON.stringify(matchFilters),
    )
  }, [distributionId, matchFilters])

  function updateMatchAgeField(
    field: 'minAge' | 'maxAge' | 'minAgeMonths' | 'maxAgeMonths',
    value: string,
  ) {
    setMatchFilters((prev) => ({ ...prev, [field]: value }))
    setAddFilters((prev) => ({ ...prev, [field]: value }))
  }

  const showAgeMatchColumn = ageFiltersActiveFromState(matchFilters)
  const ageMatchHeader = showAgeMatchColumn
    ? ageMatchColumnLabel(matchFilters, t)
    : ''

  const contextByFamilyId = useMemo(() => {
    const map = new Map(contexts.map((ctx) => [ctx.family.id, ctx]))
    return map
  }, [contexts])

  const entryFamilyIdsKey = entries
    .map((entry) => entry.familyId)
    .sort()
    .join(',')

  const archivedContextByFamilyId = useLiveQuery(async () => {
    const missingIds = [
      ...new Set(
        entries
          .map((entry) => entry.familyId)
          .filter((familyId) => !contextByFamilyId.has(familyId)),
      ),
    ]
    const map = new Map<string, FamilyReportContext>()
    await Promise.all(
      missingIds.map(async (familyId) => {
        const ctx = await reportService.buildFamilyContextById(familyId)
        if (ctx) map.set(familyId, ctx)
      }),
    )
    return map
  }, [entryFamilyIdsKey, contexts])

  const rows = useMemo<EntryRow[]>(() => {
    return entries.map((entry) => {
      const ctx =
        contextByFamilyId.get(entry.familyId) ??
        archivedContextByFamilyId?.get(entry.familyId)
      return {
        entry,
        headName: ctx?.head ? personDisplayName(ctx.head) : t('common.emDash'),
        headNationalId: ctx?.head?.nationalId?.trim() || '',
        phone: ctx?.family.phone ?? t('common.emDash'),
        sectionName: ctx?.section?.name ?? t('common.emDash'),
        familySize: ctx?.familySize ?? 0,
        isArchived: Boolean(ctx?.family.deletedAt),
        memberSearchText: ctx ? allMatchingMemberSearchText(ctx) : '',
        ageMatchNames: ctx
          ? formatAgeMatchedMembers(ctx, matchFilters, t)
          : '',
        ...matchingMemberNameFields(ctx),
      }
    })
  }, [
    archivedContextByFamilyId,
    contextByFamilyId,
    entries,
    matchFilters,
    t,
  ])

  const existingFamilyIds = useMemo(
    () => new Set(entries.map((entry) => entry.familyId)),
    [entries],
  )

  const entryIds = useMemo(() => entries.map((entry) => entry.id), [entries])
  const selectedCount = entryIds.filter((id) => selected.has(id)).length
  const allSelected =
    entryIds.length > 0 && entryIds.every((id) => selected.has(id))
  const someSelected = selectedCount > 0 && !allSelected

  function toggleAll(checked: boolean) {
    setSelected(checked ? new Set(entryIds) : new Set())
  }

  function toggleOne(entryId: string, checked: boolean) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (checked) next.add(entryId)
      else next.delete(entryId)
      return next
    })
  }

  function startEdit() {
    if (!distribution) return
    setName(distribution.name)
    setType(distribution.type)
    setStatus(distribution.status)
    setDistributionDate(distribution.distributionDate?.slice(0, 10) ?? '')
    setNotes(distribution.notes ?? '')
    setEditingHeader(true)
  }

  async function saveHeader() {
    const trimmed = name.trim()
    if (!trimmed) {
      toast.error(t('aid.nameRequired'))
      return
    }
    try {
      await update({
        name: trimmed,
        type,
        status,
        distributionDate: distributionDate || null,
        notes: notes.trim() || null,
      })
      toast.success(t('common.toast.updated'))
      setEditingHeader(false)
    } catch {
      toast.error(t('aid.saveFailed'))
    }
  }

  async function handleDistributionStatusChange(
    next: AidDistributionStatus,
  ) {
    if (!distribution || distribution.status === next) return
    try {
      await update({ status: next })
      toast.success(t('common.toast.updated'))
    } catch {
      toast.error(t('aid.saveFailed'))
    }
  }

  async function handleDelete() {
    if (!distribution) return
    const ok = await confirm({
      title: t('aid.confirmDeleteTitle'),
      description: t('aid.confirmDeleteDescription', {
        name: distribution.name,
      }),
      confirmLabel: t('common.delete'),
      variant: 'destructive',
    })
    if (!ok) return
    try {
      await softDelete()
      toast.success(t('common.toast.deleted'))
      navigate(ROUTES.aid)
    } catch {
      toast.error(t('aid.deleteFailed'))
    }
  }

  async function handleStatusChange(entryId: string, next: AidEntryStatus) {
    try {
      await setEntryStatus(entryId, next, session?.name ?? session?.nationalId ?? null)
    } catch {
      toast.error(t('aid.saveFailed'))
    }
  }

  async function handleMarkSelectedReceived() {
    const ids = entryIds.filter((id) => selected.has(id))
    if (ids.length === 0) return
    const receivedBy = session?.name ?? session?.nationalId ?? null
    try {
      for (const id of ids) {
        await setEntryStatus(id, 'RECEIVED', receivedBy)
      }
      setSelected(new Set())
      toast.success(t('aid.toastMarkedReceived', { count: ids.length }))
    } catch {
      toast.error(t('aid.saveFailed'))
    }
  }

  const visibleMemberColumns = useMemo(
    () =>
      MATCHING_MEMBER_NAME_COLUMNS.filter((column) =>
        rows.some((row) => row[column.id]),
      ),
    [rows],
  )

  function handleExport() {
    if (!distribution) return
    exportRowsToXlsx(
      rows.map((row, index) => ({
        no: index + 1,
        headName: row.headName,
        headNationalId: row.headNationalId,
        phone: row.phone,
        section: row.sectionName,
        familySize: row.familySize,
        ...Object.fromEntries(
          visibleMemberColumns.map((column) => [column.id, row[column.id]]),
        ),
        ...(showAgeMatchColumn
          ? { ageMatchNames: row.ageMatchNames }
          : {}),
        status: t(
          AID_ENTRY_STATUSES.find((item) => item.value === row.entry.status)
            ?.labelKey ?? row.entry.status,
        ),
        receivedAt: row.entry.receivedAt?.slice(0, 16).replace('T', ' ') ?? '',
        receivedBy: row.entry.receivedBy ?? '',
        notes: row.entry.notes ?? '',
      })),
      [
        { key: 'no', header: t('aid.columns.no') },
        { key: 'headName', header: t('aid.columns.headName') },
        { key: 'headNationalId', header: t('aid.columns.headNationalId') },
        { key: 'phone', header: t('aid.columns.phone') },
        { key: 'section', header: t('aid.columns.section') },
        { key: 'familySize', header: t('aid.columns.familySize') },
        ...visibleMemberColumns.map((column) => ({
          key: column.id,
          header: t(column.labelKey),
        })),
        ...(showAgeMatchColumn
          ? [{ key: 'ageMatchNames', header: ageMatchHeader }]
          : []),
        { key: 'status', header: t('aid.columns.entryStatus') },
        { key: 'receivedAt', header: t('aid.columns.receivedAt') },
        { key: 'receivedBy', header: t('aid.columns.receivedBy') },
        { key: 'notes', header: t('common.notes') },
      ],
      `${distribution.name.replace(/\s+/g, '-')}-aid`,
    )
    toast.success(t('aid.toastExported'))
  }

  function handlePrint() {
    window.print()
  }

  const columns = useMemo<ColumnDef<EntryRow>[]>(
    () => [
      {
        id: 'select',
        header: () => (
          <Checkbox
            checked={allSelected ? true : someSelected ? 'indeterminate' : false}
            onCheckedChange={(value) => toggleAll(value === true)}
            aria-label={t('aid.selectAll')}
            disabled={entryIds.length === 0}
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={selected.has(row.original.entry.id)}
            onCheckedChange={(value) =>
              toggleOne(row.original.entry.id, value === true)
            }
            aria-label={t('aid.selectRow')}
          />
        ),
        enableSorting: false,
        meta: { excludeFromExport: true },
        size: 40,
      },
      {
        id: 'no',
        header: t('aid.columns.no'),
        cell: ({ row }) => row.index + 1,
      },
      {
        id: 'headName',
        header: t('aid.columns.headName'),
        accessorFn: (row) => row.headName,
        cell: ({ row }) => (
          <div className="flex flex-wrap items-center gap-1.5">
            <span>{row.original.headName}</span>
            {row.original.isArchived ? (
              <Badge variant="warning">{t('archive.badge')}</Badge>
            ) : null}
          </div>
        ),
      },
      {
        id: 'headNationalId',
        header: t('aid.columns.headNationalId'),
        accessorFn: (row) => row.headNationalId,
        cell: ({ row }) => (
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {row.original.headNationalId || t('common.emDash')}
          </span>
        ),
      },
      {
        id: 'phone',
        header: t('aid.columns.phone'),
        accessorFn: (row) => row.phone,
      },
      {
        id: 'section',
        header: t('aid.columns.section'),
        accessorFn: (row) => row.sectionName,
      },
      {
        id: 'familySize',
        header: t('aid.columns.familySize'),
        accessorFn: (row) => row.familySize,
      },
      ...visibleMemberColumns.map((column) => ({
        id: column.id,
        header: t(column.labelKey),
        accessorFn: (row: EntryRow) => row[column.id],
        cell: ({ row }: { row: { original: EntryRow } }) =>
          row.original[column.id] || t('common.emDash'),
      })),
      ...(showAgeMatchColumn
        ? [
            {
              id: 'ageMatchNames',
              header: ageMatchHeader,
              accessorFn: (row: EntryRow) => row.ageMatchNames,
              cell: ({ row }: { row: { original: EntryRow } }) =>
                row.original.ageMatchNames || t('common.emDash'),
            },
          ]
        : []),
      {
        id: 'status',
        header: t('aid.columns.entryStatus'),
        cell: ({ row }) => (
          <select
            className={filterSelectClassName}
            value={row.original.entry.status}
            onChange={(event) =>
              void handleStatusChange(
                row.original.entry.id,
                event.target.value as AidEntryStatus,
              )
            }
          >
            {AID_ENTRY_STATUSES.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.labelKey)}
              </option>
            ))}
          </select>
        ),
      },
      {
        id: 'receivedAt',
        header: t('aid.columns.receivedAt'),
        cell: ({ row }) =>
          formatDateTime(row.original.entry.receivedAt, i18n.language) ||
          t('common.emDash'),
      },
      {
        id: 'notes',
        header: t('common.notes'),
        cell: ({ row }) => (
          <input
            className={fieldClassName}
            defaultValue={row.original.entry.notes ?? ''}
            onBlur={(event) => {
              const value = event.target.value.trim() || null
              if (value === (row.original.entry.notes ?? null)) return
              void updateEntryNotes(row.original.entry.id, value).catch(() =>
                toast.error(t('aid.saveFailed')),
              )
            }}
          />
        ),
      },
      {
        id: 'actions',
        header: t('common.actions'),
        cell: ({ row }) => (
          <TableActions>
            <TableActionButton
              type="button"
              tone="danger"
              size="icon-sm"
              className="size-7"
              onClick={() =>
                void removeEntry(row.original.entry.id).then(() =>
                  toast.success(t('aid.toastEntryRemoved')),
                )
              }
              aria-label={t('common.remove')}
            >
              <Trash2 className="size-3.5" />
            </TableActionButton>
          </TableActions>
        ),
      },
    ],
    [
      allSelected,
      entryIds.length,
      removeEntry,
      selected,
      someSelected,
      t,
      i18n.language,
      updateEntryNotes,
      visibleMemberColumns,
      showAgeMatchColumn,
      ageMatchHeader,
    ],
  )

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
  }

  if (!distribution) {
    return (
      <div className="space-y-3">
        <p>{t('aid.notFound')}</p>
        <BackLink to={ROUTES.aid}>{t('aid.back')}</BackLink>
      </div>
    )
  }

  const typeLabel = t(aidTypeLabelKey(distribution.type))
  const statusLabel = t(
    AID_DISTRIBUTION_STATUSES.find(
      (item) => item.value === distribution.status,
    )?.labelKey ?? distribution.status,
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 print:hidden">
        <div>
          <BackLink to={ROUTES.aid} className="mb-2">
            {t('aid.back')}
          </BackLink>
          <h1 className="text-xl font-semibold tracking-tight">
            <span className="font-medium text-muted-foreground">
              {t('aid.fields.name')}:
            </span>{' '}
            <span className="text-foreground">{distribution.name}</span>
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span>{typeLabel}</span>
            <span aria-hidden>·</span>
            <label className="inline-flex items-center gap-2">
              <span className="text-xs font-medium text-foreground/70">
                {t('aid.fields.status')}
              </span>
              <select
                className={filterSelectClassName}
                value={distribution.status}
                disabled={isSaving}
                onChange={(event) =>
                  void handleDistributionStatusChange(
                    event.target.value as AidDistributionStatus,
                  )
                }
                aria-label={t('aid.fields.status')}
              >
                {AID_DISTRIBUTION_STATUSES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {t(option.labelKey)}
                  </option>
                ))}
              </select>
            </label>
            {distribution.distributionDate ? (
              <>
                <span aria-hidden>·</span>
                <span>
                  {formatDateOnly(
                    distribution.distributionDate,
                    i18n.language,
                  )}
                </span>
              </>
            ) : null}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={startEdit}>
            <Pencil className="size-4" />
            {t('common.edit')}
          </Button>
          <Button type="button" variant="outline" onClick={() => setAddOpen(true)}>
            <UserPlus className="size-4" />
            {t('aid.addFamilies')}
          </Button>
          <Button type="button" variant="outline" onClick={handleExport}>
            <Download className="size-4" />
            {t('aid.exportExcel')}
          </Button>
          <Button type="button" variant="outline" onClick={handlePrint}>
            <Printer className="size-4" />
            {t('aid.print')}
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => void handleDelete()}
          >
            <Trash2 className="size-4" />
            {t('common.delete')}
          </Button>
        </div>
      </div>

      <div className="print:hidden grid gap-3 rounded-xl border border-border bg-muted/20 p-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block min-w-0 space-y-1.5">
          <span className="text-xs font-medium text-muted-foreground">
            {t('reports.filters.minAge')}
          </span>
          <input
            type="number"
            min={0}
            className={filterFieldClassName}
            value={matchFilters.minAge}
            onChange={(event) =>
              updateMatchAgeField('minAge', event.target.value)
            }
            placeholder={t('reports.filters.ageFromPlaceholder')}
          />
        </label>
        <label className="block min-w-0 space-y-1.5">
          <span className="text-xs font-medium text-muted-foreground">
            {t('reports.filters.maxAge')}
          </span>
          <input
            type="number"
            min={0}
            className={filterFieldClassName}
            value={matchFilters.maxAge}
            onChange={(event) =>
              updateMatchAgeField('maxAge', event.target.value)
            }
            placeholder={t('reports.filters.ageToPlaceholder')}
          />
        </label>
        <label className="block min-w-0 space-y-1.5">
          <span className="text-xs font-medium text-muted-foreground">
            {t('reports.filters.minAgeMonths')}
          </span>
          <input
            type="number"
            min={0}
            className={filterFieldClassName}
            value={matchFilters.minAgeMonths}
            onChange={(event) =>
              updateMatchAgeField('minAgeMonths', event.target.value)
            }
            placeholder={t('reports.filters.ageMonthsFromPlaceholder')}
          />
        </label>
        <label className="block min-w-0 space-y-1.5">
          <span className="text-xs font-medium text-muted-foreground">
            {t('reports.filters.maxAgeMonths')}
          </span>
          <input
            type="number"
            min={0}
            className={filterFieldClassName}
            value={matchFilters.maxAgeMonths}
            onChange={(event) =>
              updateMatchAgeField('maxAgeMonths', event.target.value)
            }
            placeholder={t('reports.filters.ageMonthsToPlaceholder')}
          />
        </label>
      </div>

      <Dialog open={editingHeader} onOpenChange={setEditingHeader}>
        <DialogContent size="lg" className="print:hidden">
          <DialogHeader>
            <DialogTitle>{t('aid.editTitle')}</DialogTitle>
            <DialogDescription>{t('aid.editDescription')}</DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-4">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">{t('aid.fields.name')}</span>
              <input
                className={fieldClassName}
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoFocus
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">{t('aid.fields.type')}</span>
                <select
                  className={filterSelectClassName}
                  value={type}
                  onChange={(event) =>
                    setType(event.target.value as AidDistributionType)
                  }
                >
                  {AID_DISTRIBUTION_TYPES.map((option) => (
                    <option key={option.value} value={option.value}>
                      {t(option.labelKey)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">
                  {t('aid.fields.status')}
                </span>
                <select
                  className={filterSelectClassName}
                  value={status}
                  onChange={(event) =>
                    setStatus(event.target.value as AidDistributionStatus)
                  }
                >
                  {AID_DISTRIBUTION_STATUSES.map((option) => (
                    <option key={option.value} value={option.value}>
                      {t(option.labelKey)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">{t('aid.fields.date')}</span>
              <DateInput
                value={distributionDate}
                onChange={(event) => setDistributionDate(event.target.value)}
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">{t('common.notes')}</span>
              <textarea
                className={fieldClassName}
                rows={3}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />
            </label>
          </DialogBody>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditingHeader(false)}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="button"
              disabled={isSaving}
              onClick={() => void saveHeader()}
            >
              {isSaving ? t('common.saving') : t('common.save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="hidden print:block print:space-y-4">
        <h1 className="text-2xl font-bold">{distribution.name}</h1>
        <p>
          {typeLabel} · {statusLabel}
          {distribution.distributionDate
            ? ` · ${formatDateOnly(distribution.distributionDate, i18n.language)}`
            : ''}
        </p>
        {distribution.notes ? <p>{distribution.notes}</p> : null}
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className="border border-black p-1">{t('aid.columns.no')}</th>
              <th className="border border-black p-1">
                {t('aid.columns.headName')}
              </th>
              <th className="border border-black p-1">
                {t('aid.columns.headNationalId')}
              </th>
              <th className="border border-black p-1">
                {t('aid.columns.phone')}
              </th>
              <th className="border border-black p-1">
                {t('aid.columns.section')}
              </th>
              <th className="border border-black p-1">
                {t('aid.columns.familySize')}
              </th>
              {visibleMemberColumns.map((column) => (
                <th key={column.id} className="border border-black p-1">
                  {t(column.labelKey)}
                </th>
              ))}
              {showAgeMatchColumn ? (
                <th className="border border-black p-1">{ageMatchHeader}</th>
              ) : null}
              <th className="border border-black p-1">
                {t('aid.columns.entryStatus')}
              </th>
              <th className="border border-black p-1">
                {t('aid.columns.receivedAt')}
              </th>
              <th className="border border-black p-1">
                {t('aid.columns.signature')}
              </th>
              <th className="border border-black p-1">{t('common.notes')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.entry.id}>
                <td className="border border-black p-1">{index + 1}</td>
                <td className="border border-black p-1">{row.headName}</td>
                <td className="border border-black p-1">
                  {row.headNationalId || t('common.emDash')}
                </td>
                <td className="border border-black p-1">{row.phone}</td>
                <td className="border border-black p-1">{row.sectionName}</td>
                <td className="border border-black p-1">{row.familySize}</td>
                {visibleMemberColumns.map((column) => (
                  <td key={column.id} className="border border-black p-1">
                    {row[column.id] || t('common.emDash')}
                  </td>
                ))}
                {showAgeMatchColumn ? (
                  <td className="border border-black p-1">
                    {row.ageMatchNames || t('common.emDash')}
                  </td>
                ) : null}
                <td className="border border-black p-1">
                  {t(
                    AID_ENTRY_STATUSES.find(
                      (item) => item.value === row.entry.status,
                    )?.labelKey ?? row.entry.status,
                  )}
                </td>
                <td className="border border-black p-1">
                  {formatDateTime(row.entry.receivedAt, i18n.language)}
                </td>
                <td className="border border-black p-1">&nbsp;</td>
                <td className="border border-black p-1">
                  {row.entry.notes ?? ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="print:hidden">
        {rows.length === 0 ? (
          <EmptyState
            icon={UserPlus}
            title={t('aid.emptyEntriesTitle')}
            description={t('aid.emptyEntriesHint')}
            action={
              <Button type="button" onClick={() => setAddOpen(true)}>
                <UserPlus data-icon="inline-start" />
                {t('aid.addFamilies')}
              </Button>
            }
          />
        ) : (
          <DataGrid
            columns={columns}
            data={rows}
            emptyMessage={t('aid.emptyEntriesFiltered')}
            searchPlaceholder={t('aid.searchEntriesPlaceholder')}
            exportFileName={distribution.name.replace(/\s+/g, '-') || 'aid'}
            toolbarExtra={
              selectedCount > 0 ? (
                <Button
                  type="button"
                  size="sm"
                  disabled={isSaving}
                  onClick={() => void handleMarkSelectedReceived()}
                >
                  <CheckCheck data-icon="inline-start" />
                  {t('aid.markSelectedReceived', { count: selectedCount })}
                </Button>
              ) : null
            }
            getRowSearchText={(row) =>
              [
                row.headName,
                row.headNationalId,
                row.phone,
                row.sectionName,
                String(row.familySize),
                row.disabilityNames,
                row.chronicDiseaseNames,
                row.pregnantOrBreastfeedingNames,
                row.womanHeadedNames,
                row.elderlyNames,
                row.childNames,
                row.ageMatchNames,
                row.memberSearchText,
                row.entry.status,
                row.entry.notes,
                row.entry.receivedBy,
                t(
                  AID_ENTRY_STATUSES.find(
                    (item) => item.value === row.entry.status,
                  )?.labelKey ?? row.entry.status,
                ),
              ]
                .filter(Boolean)
                .join(' ')
            }
          />
        )}
      </div>

      <AddFamiliesSheet
        open={addOpen}
        onOpenChange={setAddOpen}
        existingFamilyIds={existingFamilyIds}
        onAdd={addFamilies}
        filters={addFilters}
        onFiltersChange={setAddFilters}
        onFiltersApplied={(next) => {
          setMatchFilters(next)
          setAddFilters(next)
        }}
      />
    </div>
  )
}

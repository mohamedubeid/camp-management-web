import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { type ColumnDef } from '@tanstack/react-table'
import { PackageOpen, Plus, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { DataGrid } from '@/components/data-grid'
import { confirm } from '@/components/confirm-dialog'
import { Button } from '@/components/ui/button'
import { ROUTES } from '@/constants/routes'
import { AidDistributionCreateSheet } from '@/features/aid/components/AidDistributionCreateSheet'
import {
  AID_DISTRIBUTION_STATUSES,
  AID_DISTRIBUTION_TYPES,
} from '@/features/aid/constants'
import { useAidDistributions } from '@/hooks/useAidDistributions'
import type { AidDistributionSummary } from '@/services/aid-distribution.service'
import { cn } from '@/lib/utils'

function statusBadgeClass(status: string) {
  switch (status) {
    case 'OPEN':
      return 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200'
    case 'COMPLETED':
      return 'bg-slate-500/15 text-slate-800 dark:text-slate-200'
    default:
      return 'bg-amber-500/15 text-amber-900 dark:text-amber-100'
  }
}

export function AidDistributionsPage() {
  const { t } = useTranslation()
  const { summaries, isLoading, softDelete } = useAidDistributions()
  const [createOpen, setCreateOpen] = useState(false)

  async function handleDelete(row: AidDistributionSummary) {
    const ok = await confirm({
      title: t('aid.confirmDeleteTitle'),
      description: t('aid.confirmDeleteDescription', { name: row.name }),
      confirmLabel: t('common.delete'),
      variant: 'destructive',
    })
    if (!ok) return
    try {
      await softDelete(row.id)
      toast.success(t('common.toast.deleted'))
    } catch {
      toast.error(t('aid.deleteFailed'))
    }
  }

  const columns = useMemo<ColumnDef<AidDistributionSummary>[]>(
    () => [
      {
        id: 'name',
        header: t('aid.columns.name'),
        accessorFn: (row) => row.name,
        cell: ({ row }) => (
          <Link
            to={ROUTES.aidDetail(row.original.id)}
            className="font-medium text-sky-800 underline-offset-2 hover:underline dark:text-sky-200"
          >
            {row.original.name}
          </Link>
        ),
      },
      {
        id: 'type',
        header: t('aid.columns.type'),
        accessorFn: (row) => row.type,
        cell: ({ row }) => {
          const labelKey =
            AID_DISTRIBUTION_TYPES.find(
              (item) => item.value === row.original.type,
            )?.labelKey ?? row.original.type
          return t(labelKey)
        },
      },
      {
        id: 'familyCount',
        header: t('aid.columns.families'),
        accessorFn: (row) => row.familyCount,
      },
      {
        id: 'receivedCount',
        header: t('aid.columns.received'),
        accessorFn: (row) => `${row.receivedCount}/${row.familyCount}`,
      },
      {
        id: 'status',
        header: t('aid.columns.status'),
        accessorFn: (row) => row.status,
        cell: ({ row }) => {
          const labelKey =
            AID_DISTRIBUTION_STATUSES.find(
              (item) => item.value === row.original.status,
            )?.labelKey ?? row.original.status
          return (
            <span
              className={cn(
                'inline-flex rounded-md px-2 py-0.5 text-xs font-medium',
                statusBadgeClass(row.original.status),
              )}
            >
              {t(labelKey)}
            </span>
          )
        },
      },
      {
        id: 'distributionDate',
        header: t('aid.columns.date'),
        accessorFn: (row) => row.distributionDate ?? '',
        cell: ({ row }) =>
          row.original.distributionDate?.slice(0, 10) || t('common.emDash'),
      },
      {
        id: 'actions',
        header: t('common.actions'),
        cell: ({ row }) => (
          <div className="flex items-center gap-1">
            <Button asChild size="sm" variant="outline">
              <Link to={ROUTES.aidDetail(row.original.id)}>
                {t('aid.open')}
              </Link>
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="text-destructive"
              onClick={() => void handleDelete(row.original)}
              aria-label={t('common.delete')}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        ),
      },
    ],
    [t],
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            {t('aid.pageTitle')}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('aid.description')}
          </p>
        </div>
        <Button type="button" onClick={() => setCreateOpen(true)}>
          <Plus className="size-4" />
          {t('aid.new')}
        </Button>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
      ) : summaries.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border py-16 text-center">
          <PackageOpen className="size-10 text-muted-foreground/60" />
          <div>
            <p className="font-medium">{t('aid.emptyTitle')}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {t('aid.emptyHint')}
            </p>
          </div>
          <Button type="button" onClick={() => setCreateOpen(true)}>
            <Plus className="size-4" />
            {t('aid.new')}
          </Button>
        </div>
      ) : (
        <DataGrid
          columns={columns}
          data={summaries}
          emptyMessage={t('aid.emptyFiltered')}
          searchPlaceholder={t('aid.searchPlaceholder')}
          exportFileName="aid-distributions"
          getRowSearchText={(row) =>
            [
              row.name,
              row.type,
              row.status,
              row.distributionDate,
              row.notes,
              t(
                AID_DISTRIBUTION_TYPES.find((item) => item.value === row.type)
                  ?.labelKey ?? row.type,
              ),
              t(
                AID_DISTRIBUTION_STATUSES.find(
                  (item) => item.value === row.status,
                )?.labelKey ?? row.status,
              ),
            ]
              .filter(Boolean)
              .join(' ')
          }
        />
      )}

      <AidDistributionCreateSheet
        open={createOpen}
        onOpenChange={setCreateOpen}
      />
    </div>
  )
}

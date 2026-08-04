import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { type ColumnDef } from '@tanstack/react-table'
import { Eye, PackageOpen, Plus, Trash2 } from 'lucide-react'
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
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ROUTES } from '@/constants/routes'
import { AidDistributionCreateSheet } from '@/features/aid/components/AidDistributionCreateSheet'
import {
  AID_DISTRIBUTION_STATUSES,
  AID_DISTRIBUTION_TYPES,
} from '@/features/aid/constants'
import { useAidDistributions } from '@/hooks/useAidDistributions'
import type { AidDistributionSummary } from '@/services/aid-distribution.service'

function statusBadgeVariant(
  status: string,
): 'success' | 'muted' | 'warning' {
  switch (status) {
    case 'OPEN':
      return 'success'
    case 'COMPLETED':
      return 'muted'
    default:
      return 'warning'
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
        meta: { isPrimary: true },
        cell: ({ row }) => (
          <Link
            to={ROUTES.aidDetail(row.original.id)}
            className="font-medium text-primary underline-offset-2 hover:underline"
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
            <Badge variant={statusBadgeVariant(row.original.status)}>
              {t(labelKey)}
            </Badge>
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
          <TableActions>
            <TableActionButton asChild type="button" tone="primary">
              <Link to={ROUTES.aidDetail(row.original.id)}>
                <Eye className="size-3.5" />
                {t('aid.open')}
              </Link>
            </TableActionButton>
            <TableActionButton
              type="button"
              tone="danger"
              size="icon-sm"
              className="size-7"
              onClick={() => void handleDelete(row.original)}
              aria-label={t('common.delete')}
            >
              <Trash2 className="size-3.5" />
            </TableActionButton>
          </TableActions>
        ),
      },
    ],
    [t],
  )

  return (
    <div className="space-y-6 text-start">
      <PageHeader
        title={t('aid.pageTitle')}
        description={t('aid.description')}
        actions={
          <Button type="button" onClick={() => setCreateOpen(true)}>
            <Plus data-icon="inline-start" />
            {t('aid.new')}
          </Button>
        }
      />

      {isLoading ? (
        <DataGrid
          columns={columns}
          data={[]}
          isLoading
          emptyMessage={t('aid.emptyFiltered')}
          exportFileName="aid-distributions"
          enableSearch={false}
        />
      ) : summaries.length === 0 ? (
        <EmptyState
          icon={PackageOpen}
          title={t('aid.emptyTitle')}
          description={t('aid.emptyHint')}
          action={
            <Button type="button" onClick={() => setCreateOpen(true)}>
              <Plus data-icon="inline-start" />
              {t('aid.new')}
            </Button>
          }
        />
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

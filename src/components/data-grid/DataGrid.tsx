import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type ColumnFiltersState,
  type FilterFn,
  type Row,
  type SortingState,
  type VisibilityState,
} from '@tanstack/react-table'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Download,
  Inbox,
} from 'lucide-react'

import { EmptyState } from '@/components/common/EmptyState'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { filterSelectClassName } from '@/components/forms/field-styles'
import { columnVisibilityStorageKey } from '@/constants/storage-keys'
import {
  exportRowsToXlsx,
  type ExportColumn,
} from '@/lib/export/xlsx'
import { cn } from '@/lib/utils'

export type DataGridColumnMeta = {
  /** Exclude from Excel export (e.g. actions). Default false. */
  excludeFromExport?: boolean
  /** Header label in Excel. Defaults to column header string. */
  exportHeader?: string
  /** Prefer this column as the mobile card title. */
  isPrimary?: boolean
  /** Hide this column from mobile card detail rows (still in table). */
  hideOnCard?: boolean
}

declare module '@tanstack/react-table' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData, TValue> {
    excludeFromExport?: boolean
    exportHeader?: string
    isPrimary?: boolean
    hideOnCard?: boolean
  }
}

interface DataGridProps<TData> {
  data: TData[]
  columns: ColumnDef<TData, unknown>[]
  isLoading?: boolean
  emptyMessage?: string
  searchPlaceholder?: string
  /** Enable the global search box. Default true. */
  enableSearch?: boolean
  /** Text used by the global search box. Required when enableSearch is true. */
  getRowSearchText?: (row: TData) => string
  exportFileName: string
  /**
   * When set, the Export button calls this with the current filtered rows
   * instead of the built-in visible-columns export (e.g. open a column-picker dialog).
   */
  onExportClick?: (rows: TData[]) => void
  /** Optional controls rendered in the toolbar (e.g. section filter). */
  toolbarExtra?: React.ReactNode
  className?: string
  /** Default page size. */
  pageSize?: number
  /**
   * Initial column visibility. Columns set to `false` start hidden
   * (still available in the Columns picker).
   * Overridden by a stored preference when `columnVisibilityKey` is set.
   */
  initialColumnVisibility?: VisibilityState
  /**
   * Persist column visibility in localStorage under this table id
   * (survives page reloads).
   */
  columnVisibilityKey?: string
  /**
   * Column ids that must stay visible (e.g. while a matching filter is on).
   * Overrides both the initial and stored hidden state.
   */
  forceVisibleColumns?: readonly string[]
  /**
   * On viewports below `md`, render rows as stacked cards instead of a table.
   * Default true for CRUD grids.
   */
  mobileCards?: boolean
}

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100] as const

function isActionsColumn(columnId: string, meta?: DataGridColumnMeta) {
  return columnId === 'actions' || meta?.excludeFromExport === true
}

function readStoredColumnVisibility(tableId: string): VisibilityState | null {
  try {
    const raw = localStorage.getItem(columnVisibilityStorageKey(tableId))
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null
    }
    return parsed as VisibilityState
  } catch {
    return null
  }
}

function writeStoredColumnVisibility(
  tableId: string,
  visibility: VisibilityState,
) {
  try {
    localStorage.setItem(
      columnVisibilityStorageKey(tableId),
      JSON.stringify(visibility),
    )
  } catch {
    // Ignore quota / private-mode failures.
  }
}

function DataGridMobileCards<TData>({
  rows,
  emptyMessage,
  isLoading,
}: {
  rows: Row<TData>[]
  emptyMessage?: string
  isLoading: boolean
}) {
  const { t } = useTranslation()

  if (isLoading) {
    return (
      <div className="space-y-3 md:hidden">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="space-y-3 rounded-xl border border-border bg-card p-4"
          >
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </div>
        ))}
      </div>
    )
  }

  if (rows.length === 0) {
    return (
      <div className="md:hidden">
        <EmptyState
          icon={Inbox}
          title={emptyMessage ?? t('dataGrid.empty')}
          className="py-10"
        />
      </div>
    )
  }

  return (
    <div className="space-y-3 md:hidden">
      {rows.map((row) => {
        const cells = row.getVisibleCells()
        const actionCells = cells.filter((cell) =>
          isActionsColumn(cell.column.id, cell.column.columnDef.meta),
        )
        const contentCells = cells.filter(
          (cell) =>
            !isActionsColumn(cell.column.id, cell.column.columnDef.meta) &&
            !cell.column.columnDef.meta?.hideOnCard,
        )
        const primaryCell =
          contentCells.find((cell) => cell.column.columnDef.meta?.isPrimary) ??
          contentCells[0]
        const detailCells = contentCells.filter(
          (cell) => cell.id !== primaryCell?.id,
        )

        return (
          <article
            key={row.id}
            className="rounded-xl border border-border bg-card p-3.5 shadow-xs sm:p-4"
          >
            {primaryCell ? (
              <div className="mb-3 text-base font-semibold leading-snug text-foreground">
                {flexRender(
                  primaryCell.column.columnDef.cell,
                  primaryCell.getContext(),
                )}
              </div>
            ) : null}

            {detailCells.length > 0 ? (
              <dl className="space-y-2.5 border-t border-border/70 pt-3">
                {detailCells.map((cell) => {
                  const header = cell.column.columnDef.header
                  const label =
                    typeof header === 'string' ? header : cell.column.id
                  return (
                    <div
                      key={cell.id}
                      className="grid grid-cols-[minmax(0,38%)_minmax(0,62%)] items-start gap-2 text-sm"
                    >
                      <dt className="text-xs font-medium text-muted-foreground">
                        {label}
                      </dt>
                      <dd className="min-w-0 text-start break-words text-foreground [&_*]:whitespace-normal">
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </dd>
                    </div>
                  )
                })}
              </dl>
            ) : null}

            {actionCells.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2 border-t border-border/70 pt-3">
                {actionCells.map((cell) => (
                  <div key={cell.id} className="min-w-0 grow sm:grow-0">
                    {flexRender(
                      cell.column.columnDef.cell,
                      cell.getContext(),
                    )}
                  </div>
                ))}
              </div>
            ) : null}
          </article>
        )
      })}
    </div>
  )
}

export function DataGrid<TData>({
  data,
  columns,
  isLoading = false,
  emptyMessage,
  searchPlaceholder,
  enableSearch = true,
  getRowSearchText,
  exportFileName,
  onExportClick,
  toolbarExtra,
  className,
  pageSize: initialPageSize = 25,
  initialColumnVisibility,
  columnVisibilityKey,
  forceVisibleColumns,
  mobileCards = true,
}: DataGridProps<TData>) {
  const { t } = useTranslation()
  const [sorting, setSorting] = useState<SortingState>([])
  const [globalFilter, setGlobalFilter] = useState('')
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(
    () => {
      if (columnVisibilityKey) {
        const stored = readStoredColumnVisibility(columnVisibilityKey)
        if (stored) return stored
      }
      return initialColumnVisibility ?? {}
    },
  )
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: initialPageSize,
  })

  useEffect(() => {
    setPagination((prev) =>
      prev.pageSize === initialPageSize
        ? prev
        : { pageIndex: 0, pageSize: initialPageSize },
    )
  }, [initialPageSize])

  useEffect(() => {
    if (!columnVisibilityKey) return
    writeStoredColumnVisibility(columnVisibilityKey, columnVisibility)
  }, [columnVisibility, columnVisibilityKey])

  const forceVisibleKey = forceVisibleColumns?.join('|') ?? ''
  useEffect(() => {
    if (!forceVisibleColumns?.length) return
    setColumnVisibility((prev) => {
      let changed = false
      const next = { ...prev }
      for (const columnId of forceVisibleColumns) {
        if (next[columnId] !== true) {
          next[columnId] = true
          changed = true
        }
      }
      return changed ? next : prev
    })
  }, [forceVisibleKey, forceVisibleColumns])

  const globalFilterFn: FilterFn<TData> = (row, _columnId, filterValue) => {
    if (!getRowSearchText) return true
    const query = String(filterValue ?? '')
      .trim()
      .toLowerCase()
    if (!query) return true
    return getRowSearchText(row.original).toLowerCase().includes(query)
  }

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      globalFilter: enableSearch ? globalFilter : '',
      columnFilters,
      columnVisibility,
      pagination,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: enableSearch ? setGlobalFilter : undefined,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange: setPagination,
    globalFilterFn: enableSearch ? globalFilterFn : undefined,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  })

  const { rows } = table.getRowModel()
  const filteredCount = table.getFilteredRowModel().rows.length
  const colCount = table.getVisibleLeafColumns().length || 1
  const pageCount = table.getPageCount()
  const pageIndex = table.getState().pagination.pageIndex

  function handleExport() {
    const exportable = table
      .getAllLeafColumns()
      .filter(
        (column) =>
          column.getIsVisible() && !column.columnDef.meta?.excludeFromExport,
      )

    const exportColumns: ExportColumn[] = exportable.map((column) => ({
      key: column.id,
      header:
        column.columnDef.meta?.exportHeader ??
        (typeof column.columnDef.header === 'string'
          ? column.columnDef.header
          : column.id),
    }))

    const sheetRows = table.getFilteredRowModel().rows.map((row) => {
      const out: Record<string, string | number | boolean | null | undefined> =
        {}
      for (const column of exportable) {
        const value = row.getValue(column.id)
        if (
          typeof value === 'string' ||
          typeof value === 'number' ||
          typeof value === 'boolean' ||
          value == null
        ) {
          out[column.id] = value
        } else {
          out[column.id] = String(value)
        }
      }
      return out
    })

    exportRowsToXlsx(sheetRows, exportColumns, exportFileName)
  }

  const hideableColumns = table
    .getAllLeafColumns()
    .filter((column) => column.getCanHide())

  const showSearchToolbar = enableSearch || Boolean(toolbarExtra)

  const tableActions = (
    <div className="flex flex-wrap gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="outline" size="sm" className="hidden md:inline-flex">
            <Columns3 data-icon="inline-start" />
            {t('dataGrid.columns')}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuLabel>{t('dataGrid.toggleColumns')}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {hideableColumns.map((column) => (
            <DropdownMenuCheckboxItem
              key={column.id}
              checked={column.getIsVisible()}
              onCheckedChange={(value) =>
                column.toggleVisibility(Boolean(value))
              }
              onSelect={(event) => event.preventDefault()}
            >
              {typeof column.columnDef.header === 'string'
                ? column.columnDef.header
                : column.id}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={filteredCount === 0}
        onClick={() => {
          if (onExportClick) {
            onExportClick(
              table.getFilteredRowModel().rows.map((row) => row.original),
            )
            return
          }
          handleExport()
        }}
      >
        <Download data-icon="inline-start" />
        <span className="hidden xs:inline sm:inline">
          {t('dataGrid.exportExcel')}
        </span>
        <span className="sm:hidden">{t('dataGrid.exportExcel')}</span>
      </Button>
    </div>
  )

  return (
    <div className={cn('space-y-3', className)}>
      {showSearchToolbar ? (
        <div className="flex flex-col gap-2 rounded-xl border border-border bg-muted/40 p-3 sm:flex-row sm:flex-wrap sm:items-center">
          {enableSearch ? (
            <Input
              className="w-full min-w-0 flex-1 bg-background sm:min-w-56 sm:max-w-md"
              placeholder={searchPlaceholder ?? t('dataGrid.search')}
              value={globalFilter}
              onChange={(event) => setGlobalFilter(event.target.value)}
            />
          ) : null}
          {toolbarExtra ? (
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
              {toolbarExtra}
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">
          {isLoading
            ? t('common.loading')
            : t('dataGrid.rowCount', { count: filteredCount })}
        </p>
        {tableActions}
      </div>

      {mobileCards ? (
        <DataGridMobileCards
          rows={rows}
          emptyMessage={emptyMessage}
          isLoading={isLoading}
        />
      ) : null}

      <div
        className={cn(
          'overflow-x-auto rounded-xl border border-border bg-card shadow-xs',
          mobileCards && 'hidden md:block',
        )}
      >
        <table className="w-full min-w-[40rem] caption-bottom text-sm">
          <thead className="sticky top-0 z-10 border-b border-border bg-muted/80 backdrop-blur-sm">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort()
                  const sorted = header.column.getIsSorted()
                  return (
                    <th
                      key={header.id}
                      className="h-11 px-3 text-start align-middle text-xs font-medium tracking-wide whitespace-nowrap text-muted-foreground"
                      style={{ width: header.getSize() }}
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                          {sorted === 'asc' ? (
                            <ArrowUp className="size-3.5 text-primary" />
                          ) : sorted === 'desc' ? (
                            <ArrowDown className="size-3.5 text-primary" />
                          ) : (
                            <ArrowUpDown className="size-3.5 opacity-40" />
                          )}
                        </button>
                      ) : (
                        flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )
                      )}
                    </th>
                  )
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, rowIndex) => (
                <tr
                  key={`skeleton-${rowIndex}`}
                  className="border-b border-border/60"
                >
                  {Array.from({ length: colCount }).map((_, cellIndex) => (
                    <td key={cellIndex} className="px-3 py-3">
                      <Skeleton className="h-4 w-full max-w-40" />
                    </td>
                  ))}
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={colCount} className="p-0">
                  <EmptyState
                    icon={Inbox}
                    title={emptyMessage ?? t('dataGrid.empty')}
                    className="rounded-none border-0 bg-transparent py-12"
                  />
                </td>
              </tr>
            ) : (
              rows.map((row, index) => (
                <tr
                  key={row.id}
                  className={cn(
                    'border-b border-border/60 transition-colors hover:bg-muted/50',
                    index % 2 === 1 && 'bg-muted/25',
                  )}
                >
                  {row.getVisibleCells().map((cell) => {
                    const isActions = isActionsColumn(
                      cell.column.id,
                      cell.column.columnDef.meta,
                    )
                    return (
                      <td
                        key={cell.id}
                        className={cn(
                          'px-3 py-2.5 align-middle text-foreground',
                          isActions
                            ? 'whitespace-nowrap'
                            : 'max-w-72 min-w-0 break-words whitespace-normal',
                        )}
                        style={{
                          width: cell.column.getSize(),
                          minWidth: Math.min(cell.column.getSize(), 120),
                        }}
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted/30 px-3 py-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{t('dataGrid.rowsPerPage')}</span>
          <select
            className={`${filterSelectClassName} h-8 w-auto min-w-16`}
            value={table.getState().pagination.pageSize}
            onChange={(event) => {
              table.setPageSize(Number(event.target.value))
            }}
          >
            {PAGE_SIZE_OPTIONS.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>

        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
          <p className="text-xs text-muted-foreground">
            {t('dataGrid.pageOf', {
              page: pageCount === 0 ? 0 : pageIndex + 1,
              pages: pageCount,
            })}
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.previousPage()}
            >
              <ChevronLeft
                data-icon="inline-start"
                className="rtl:rotate-180"
              />
              <span className="hidden sm:inline">{t('dataGrid.previous')}</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!table.getCanNextPage()}
              onClick={() => table.nextPage()}
            >
              <span className="hidden sm:inline">{t('dataGrid.next')}</span>
              <ChevronRight
                data-icon="inline-end"
                className="rtl:rotate-180"
              />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

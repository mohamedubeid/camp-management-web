import { useState } from 'react'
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
}

declare module '@tanstack/react-table' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData, TValue> {
    excludeFromExport?: boolean
    exportHeader?: string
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
  /** Optional controls rendered in the toolbar (e.g. section filter). */
  toolbarExtra?: React.ReactNode
  className?: string
  /** Default page size. */
  pageSize?: number
}

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100] as const

export function DataGrid<TData>({
  data,
  columns,
  isLoading = false,
  emptyMessage,
  searchPlaceholder,
  enableSearch = true,
  getRowSearchText,
  exportFileName,
  toolbarExtra,
  className,
  pageSize: initialPageSize = 10,
}: DataGridProps<TData>) {
  const { t } = useTranslation()
  const [sorting, setSorting] = useState<SortingState>([])
  const [globalFilter, setGlobalFilter] = useState('')
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: initialPageSize,
  })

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
          <Button type="button" variant="outline" size="sm">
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
        onClick={handleExport}
      >
        <Download data-icon="inline-start" />
        {t('dataGrid.exportExcel')}
      </Button>
    </div>
  )

  return (
    <div className={cn('space-y-3', className)}>
      {showSearchToolbar ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-muted/40 p-3">
          {enableSearch ? (
            <Input
              className="min-w-56 flex-1 basis-64 bg-background sm:max-w-md"
              placeholder={searchPlaceholder ?? t('dataGrid.search')}
              value={globalFilter}
              onChange={(event) => setGlobalFilter(event.target.value)}
            />
          ) : null}
          {toolbarExtra}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          {isLoading
            ? t('common.loading')
            : t('dataGrid.rowCount', { count: filteredCount })}
        </p>
        {tableActions}
      </div>

      <div className="overflow-auto rounded-xl border border-border bg-card shadow-xs">
        <table className="w-full caption-bottom text-sm">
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
                <tr key={`skeleton-${rowIndex}`} className="border-b border-border/60">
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
                  {row.getVisibleCells().map((cell) => (
                    <td
                      key={cell.id}
                      className="max-w-64 truncate px-3 py-2.5 align-middle whitespace-nowrap text-foreground"
                      style={{ width: cell.column.getSize() }}
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 px-3 py-2">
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

        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs text-muted-foreground">
            {t('dataGrid.pageOf', {
              page: pageCount === 0 ? 0 : pageIndex + 1,
              pages: pageCount,
            })}
          </p>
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
            {t('dataGrid.previous')}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
          >
            {t('dataGrid.next')}
            <ChevronRight
              data-icon="inline-end"
              className="rtl:rotate-180"
            />
          </Button>
        </div>
      </div>
    </div>
  )
}

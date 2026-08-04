import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  type DragEndEvent,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import {
  listPickerColumns,
  type FamilyColumnCategory,
  type FamilyColumnDefinition,
} from '@/features/reports/lib/family-column-catalog'
import { cn } from '@/lib/utils'

const CATEGORY_ORDER: FamilyColumnCategory[] = [
  'identity',
  'spouse',
  'counts',
  'health',
  'location',
  'other',
]

type ReportColumnPickerProps = {
  selectedKeys: string[]
  onChange: (keys: string[]) => void
}

function columnLabel(
  column: FamilyColumnDefinition,
  t: (key: string) => string,
) {
  return column.groupLabelKey
    ? `${t(column.groupLabelKey)} — ${t(column.labelKey)}`
    : t(column.labelKey)
}

function SortableSelectedItem({
  id,
  label,
  onRemove,
}: {
  id: string
  label: string
  onRemove: () => void
}) {
  const { t } = useTranslation()
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id })

  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className={cn(
        'flex items-center gap-1 rounded-lg border border-border/70 bg-background px-1 py-1',
        isDragging && 'z-10 border-sky-500/50 bg-sky-500/5 shadow-md',
      )}
    >
      <button
        type="button"
        className="inline-flex size-7 shrink-0 cursor-grab items-center justify-center rounded-md text-muted-foreground hover:bg-muted active:cursor-grabbing"
        aria-label={t('reports.dragToReorder')}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-3.5" />
      </button>
      <span className="min-w-0 flex-1 truncate text-sm">{label}</span>
      <label className="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center">
        <input
          type="checkbox"
          className="size-3.5 accent-primary"
          checked
          onChange={onRemove}
          aria-label={t('common.remove')}
        />
      </label>
    </li>
  )
}

export function ReportColumnPicker({
  selectedKeys,
  onChange,
}: ReportColumnPickerProps) {
  const { t } = useTranslation()
  const catalog = listPickerColumns()
  const selectedSet = new Set(selectedKeys)
  const catalogByKey = new Map(catalog.map((column) => [column.key, column]))

  const availableByCategory = CATEGORY_ORDER.map((category) => ({
    category,
    columns: catalog.filter(
      (column) =>
        column.category === category && !selectedSet.has(column.key),
    ),
  })).filter((group) => group.columns.length > 0)

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  function addColumn(key: string) {
    if (selectedSet.has(key)) return
    onChange([...selectedKeys, key])
  }

  function removeColumn(key: string) {
    onChange(selectedKeys.filter((item) => item !== key))
  }

  function selectAll() {
    onChange(catalog.map((column) => column.key))
  }

  function selectNone() {
    onChange([])
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = selectedKeys.indexOf(String(active.id))
    const newIndex = selectedKeys.indexOf(String(over.id))
    if (oldIndex < 0 || newIndex < 0) return
    onChange(arrayMove(selectedKeys, oldIndex, newIndex))
  }

  return (
    <section className="space-y-3 rounded-xl border border-border/70 bg-card p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <h2 className="text-sm font-semibold text-foreground">
            {t('reports.columnsTitle')}
          </h2>
          <p className="text-xs text-muted-foreground">
            {t('reports.columnsMergedHint')}
          </p>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" onClick={selectAll}>
            {t('reports.selectAllColumns')}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={selectNone}>
            {t('reports.clearColumns')}
          </Button>
        </div>
      </div>

      <div className="max-h-[28rem] space-y-4 overflow-y-auto pe-1">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-muted-foreground">
              {t('reports.selectedColumns', { count: selectedKeys.length })}
            </p>
            {selectedKeys.length > 0 ? (
              <p className="text-xs text-muted-foreground">
                {t('reports.dragHint')}
              </p>
            ) : null}
          </div>

          {selectedKeys.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-sm text-muted-foreground">
              {t('reports.noColumnsSelected')}
            </p>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={selectedKeys}
                strategy={verticalListSortingStrategy}
              >
                <ul className="space-y-1.5">
                  {selectedKeys.map((key) => {
                    const column = catalogByKey.get(key)
                    return (
                      <SortableSelectedItem
                        key={key}
                        id={key}
                        label={
                          column ? columnLabel(column, t) : key
                        }
                        onRemove={() => removeColumn(key)}
                      />
                    )
                  })}
                </ul>
              </SortableContext>
            </DndContext>
          )}
        </div>

        {availableByCategory.length > 0 ? (
          <div className="space-y-3 border-t border-border/60 pt-3">
            <p className="text-xs font-medium text-muted-foreground">
              {t('reports.availableColumns')}
            </p>
            {availableByCategory.map(({ category, columns }) => (
              <div key={category} className="space-y-1.5">
                <p className="text-xs font-medium text-foreground/70">
                  {t(`reports.categories.${category}`)}
                </p>
                <ul className="space-y-1">
                  {columns.map((column) => (
                    <li key={column.key}>
                      <label className="flex cursor-pointer items-start gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted/60">
                        <input
                          type="checkbox"
                          className="mt-0.5 size-3.5 accent-primary"
                          checked={false}
                          onChange={() => addColumn(column.key)}
                        />
                        <span className="leading-snug">
                          {columnLabel(column, t)}
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  )
}

import { useMemo, useState } from 'react'
import { Download, Save, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { confirm } from '@/components/confirm-dialog'
import { Button } from '@/components/ui/button'
import {
  fieldClassName,
  filterSelectClassName,
} from '@/components/forms/field-styles'
import { ReportColumnPicker } from '@/features/reports/components/ReportColumnPicker'
import { ReportFiltersPanel } from '@/features/reports/components/ReportFiltersPanel'
import { ReportPreviewTable } from '@/features/reports/components/ReportPreviewTable'
import { runFamilyReport } from '@/features/reports/lib/report-engine'
import {
  BLDA_PRESET_ID,
  cloneDefinition,
  createBlankFamilyPreset,
  createBldaPreset,
  deleteReportPreset,
  isBuiltinPresetId,
  listReportPresets,
  saveReportPreset,
  saveReportPresetAs,
} from '@/features/reports/lib/report-presets'
import {
  EMPTY_FAMILY_REPORT_FILTERS,
  filtersStateToReportFilters,
  reportFiltersToState,
  type FamilyReportFiltersState,
  type ReportDefinition,
} from '@/features/reports/types/report-definition'
import { useCamps } from '@/hooks/useCamps'
import { useFamilyReportContexts } from '@/hooks/useFamilyReportContexts'
import { useCities, useGovernorates } from '@/hooks/useLookups'
import { useSections } from '@/hooks/useSections'
import { exportGroupedRowsToXlsx } from '@/lib/export/xlsx'

function safeFileName(title: string): string {
  const cleaned = title
    .trim()
    .replace(/[<>:"/\\|?*]+/g, '')
    .replace(/\s+/g, '-')
  return cleaned || 'family-report'
}

export function ReportsPage() {
  const { t } = useTranslation()
  const { contexts, isLoading } = useFamilyReportContexts()
  const { camps } = useCamps()
  const { sections } = useSections()
  const { governorates } = useGovernorates()
  const { cities } = useCities()

  const [presetsVersion, setPresetsVersion] = useState(0)
  const presets = useMemo(() => {
    void presetsVersion
    return listReportPresets()
  }, [presetsVersion])

  const [definition, setDefinition] = useState<ReportDefinition>(() =>
    createBldaPreset(t('reports.presets.blda')),
  )
  const [filters, setFilters] = useState<FamilyReportFiltersState>(
    EMPTY_FAMILY_REPORT_FILTERS,
  )
  const [titleDraft, setTitleDraft] = useState(definition.title)

  const reportFilters = useMemo(
    () => filtersStateToReportFilters(filters),
    [filters],
  )

  const result = useMemo(
    () =>
      runFamilyReport(
        {
          columns: definition.columns,
          filters: reportFilters,
          sort: definition.sort,
        },
        contexts,
        t,
      ),
    [contexts, definition.columns, definition.sort, reportFilters, t],
  )

  function refreshPresets() {
    setPresetsVersion((value) => value + 1)
  }

  function loadPreset(id: string) {
    const preset =
      presets.find((item) => item.id === id) ??
      (id === BLDA_PRESET_ID ? createBldaPreset(t('reports.presets.blda')) : null)
    if (!preset) return
    const next = cloneDefinition(preset, {
      title:
        preset.id === BLDA_PRESET_ID ? t('reports.presets.blda') : preset.title,
    })
    setDefinition(next)
    setTitleDraft(next.title)
    setFilters(reportFiltersToState(next.filters))
  }

  function handleNew() {
    const blank = createBlankFamilyPreset(t('reports.presets.custom'))
    setDefinition(blank)
    setTitleDraft(blank.title)
    setFilters(EMPTY_FAMILY_REPORT_FILTERS)
  }

  async function handleSave() {
    const title = titleDraft.trim() || definition.title
    if (isBuiltinPresetId(definition.id)) {
      const saved = saveReportPresetAs(
        {
          ...definition,
          title,
          filters: reportFilters,
          columns: definition.columns,
        },
        title,
      )
      setDefinition(saved)
      setTitleDraft(saved.title)
      refreshPresets()
      toast.success(t('reports.toastSaved'))
      return
    }

    const saved = saveReportPreset({
      ...definition,
      title,
      filters: reportFilters,
    })
    setDefinition(saved)
    setTitleDraft(saved.title)
    refreshPresets()
    toast.success(t('reports.toastSaved'))
  }

  async function handleSaveAs() {
    const title =
      window.prompt(t('reports.saveAsPrompt'), titleDraft.trim())?.trim() ?? ''
    if (!title) return
    const saved = saveReportPresetAs(
      {
        ...definition,
        filters: reportFilters,
        columns: definition.columns,
      },
      title,
    )
    setDefinition(saved)
    setTitleDraft(saved.title)
    refreshPresets()
    toast.success(t('reports.toastSaved'))
  }

  async function handleDelete() {
    if (isBuiltinPresetId(definition.id)) return
    const confirmed = await confirm({
      title: t('reports.confirmDeleteTitle'),
      description: t('reports.confirmDeleteDescription', {
        name: definition.title,
      }),
      confirmLabel: t('common.delete'),
      variant: 'destructive',
    })
    if (!confirmed) return
    deleteReportPreset(definition.id)
    refreshPresets()
    loadPreset(BLDA_PRESET_ID)
    toast.success(t('reports.toastDeleted'))
  }

  function handleExport() {
    if (definition.columns.length === 0) {
      toast.error(t('reports.noColumnsSelected'))
      return
    }
    exportGroupedRowsToXlsx(
      result.rows,
      result.headers,
      safeFileName(titleDraft || definition.title),
      t('reports.sheetName'),
    )
    toast.success(t('reports.toastExported'))
  }

  return (
    <div className="space-y-6 text-start">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          {t('reports.pageTitle')}
        </h1>
        <p className="text-sm text-muted-foreground">
          {t('reports.description')}
        </p>
      </div>

      <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 sm:flex-row sm:flex-wrap sm:items-end">
        <label className="min-w-48 flex-1 space-y-1.5">
          <span className="text-xs font-medium text-muted-foreground">
            {t('reports.preset')}
          </span>
          <select
            className={filterSelectClassName}
            value={definition.id}
            onChange={(event) => loadPreset(event.target.value)}
          >
            {presets.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.id === BLDA_PRESET_ID
                  ? t('reports.presets.blda')
                  : preset.title}
              </option>
            ))}
            {!presets.some((preset) => preset.id === definition.id) ? (
              <option value={definition.id}>{definition.title}</option>
            ) : null}
          </select>
        </label>

        <label className="min-w-48 flex-1 space-y-1.5">
          <span className="text-xs font-medium text-muted-foreground">
            {t('reports.reportTitle')}
          </span>
          <input
            className={fieldClassName}
            value={titleDraft}
            onChange={(event) => setTitleDraft(event.target.value)}
          />
        </label>

        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={handleNew}>
            {t('reports.newReport')}
          </Button>
          <Button type="button" variant="outline" onClick={handleSave}>
            <Save className="size-3.5" />
            {t('common.save')}
          </Button>
          <Button type="button" variant="outline" onClick={handleSaveAs}>
            {t('reports.saveAs')}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={isBuiltinPresetId(definition.id)}
            onClick={handleDelete}
          >
            <Trash2 className="size-3.5" />
            {t('common.delete')}
          </Button>
          <Button type="button" onClick={handleExport}>
            <Download className="size-3.5" />
            {t('reports.exportExcel')}
          </Button>
        </div>
      </section>

      <ReportColumnPicker
        selectedKeys={definition.columns}
        onChange={(columns) =>
          setDefinition((current) => ({ ...current, columns }))
        }
      />

      <ReportFiltersPanel
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters(EMPTY_FAMILY_REPORT_FILTERS)}
        camps={camps}
        sections={sections}
        governorates={governorates}
        cities={cities}
      />

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">{t('reports.previewTitle')}</h2>
          <p className="text-xs text-muted-foreground">
            {t('reports.rowCount', { count: result.rows.length })}
          </p>
        </div>
        <ReportPreviewTable
          headers={result.headers}
          rows={result.rows}
          isLoading={isLoading}
        />
      </section>
    </div>
  )
}

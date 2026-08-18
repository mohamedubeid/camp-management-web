import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/common/PageHeader'
import { Card, CardContent } from '@/components/ui/card'
import { filterSelectClassName } from '@/components/forms/field-styles'
import { ReportColumnPicker } from '@/features/reports/components/ReportColumnPicker'
import { ReportFiltersPanel } from '@/features/reports/components/ReportFiltersPanel'
import { ReportPreviewTable } from '@/features/reports/components/ReportPreviewTable'
import { matchesFamilyFilters, runFamilyReport } from '@/features/reports/lib/report-engine'
import {
  BLDA_PRESET_ID,
  MINISTRY_PRESET_ID,
  cloneDefinition,
  createBlankFamilyPreset,
  createBldaPreset,
  isBuiltinPresetId,
  listBuiltinReportPresets,
} from '@/features/reports/lib/report-presets'
import {
  EMPTY_FAMILY_REPORT_FILTERS,
  filtersStateToReportFilters,
  type FamilyReportFiltersState,
  type ReportDefinition,
} from '@/features/reports/types/report-definition'
import { useCamps } from '@/hooks/useCamps'
import { useFamilyReportContexts } from '@/hooks/useFamilyReportContexts'
import { useCities, useGovernorates } from '@/hooks/useLookups'
import { useSections } from '@/hooks/useSections'
import { exportBldaFromTemplate } from '@/lib/export/blda-template'
import { exportMinistryInspectionFromTemplate } from '@/lib/export/ministry-template'
import { exportGroupedRowsToXlsx } from '@/lib/export/xlsx'

const CUSTOM_REPORT_ID = 'session:custom'

function safeFileName(title: string): string {
  const cleaned = title
    .trim()
    .replace(/[<>:"/\\|?*]+/g, '')
    .replace(/\s+/g, '-')
  return cleaned || 'family-report'
}

function presetLabel(
  preset: ReportDefinition,
  t: (key: string) => string,
): string {
  if (preset.id === BLDA_PRESET_ID) return t('reports.presets.blda')
  if (preset.id === MINISTRY_PRESET_ID)
    return t('reports.presets.ministryInspection')
  return preset.title
}

function createSessionCustomReport(title: string): ReportDefinition {
  const blank = createBlankFamilyPreset(title)
  return {
    ...blank,
    id: CUSTOM_REPORT_ID,
  }
}

type ReportMode = 'builtin' | 'custom'

export function ReportsPage() {
  const { t } = useTranslation()
  const { contexts, isLoading } = useFamilyReportContexts()
  const { camps } = useCamps()
  const { sections } = useSections()
  const { governorates } = useGovernorates()
  const { cities } = useCities()

  const presets = useMemo(
    () =>
      listBuiltinReportPresets().map((preset) =>
        cloneDefinition(preset, {
          title: presetLabel(preset, t),
        }),
      ),
    [t],
  )

  const [mode, setMode] = useState<ReportMode>('builtin')
  const [definition, setDefinition] = useState<ReportDefinition>(() =>
    createBldaPreset(t('reports.presets.blda')),
  )
  const [filters, setFilters] = useState<FamilyReportFiltersState>(
    EMPTY_FAMILY_REPORT_FILTERS,
  )

  const isCustom = mode === 'custom' || !isBuiltinPresetId(definition.id)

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

  function switchToBuiltin(presetId?: string) {
    const targetId = presetId ?? presets[0]?.id ?? BLDA_PRESET_ID
    const preset =
      presets.find((item) => item.id === targetId) ??
      createBldaPreset(t('reports.presets.blda'))
    setMode('builtin')
    setDefinition(cloneDefinition(preset))
  }

  function switchToCustom() {
    setMode('custom')
    setDefinition(createSessionCustomReport(t('reports.presets.custom')))
  }

  function handleModeChange(next: ReportMode) {
    if (next === 'custom') switchToCustom()
    else switchToBuiltin(definition.id.startsWith('builtin:') ? definition.id : undefined)
  }

  function loadPreset(id: string) {
    const preset = presets.find((item) => item.id === id)
    if (!preset) return
    setMode('builtin')
    setDefinition(cloneDefinition(preset))
  }

  async function handleExport() {
    if (definition.columns.length === 0) {
      toast.error(t('reports.noColumnsSelected'))
      return
    }

    const fileName = safeFileName(definition.title)

    try {
      if (mode === 'builtin' && definition.id === BLDA_PRESET_ID) {
        await exportBldaFromTemplate(result.rows, fileName)
      } else if (mode === 'builtin' && definition.id === MINISTRY_PRESET_ID) {
        const filteredContexts = contexts.filter((ctx) =>
          matchesFamilyFilters(ctx, reportFilters),
        )
        await exportMinistryInspectionFromTemplate(
          result.rows,
          filteredContexts,
          fileName,
        )
      } else {
        exportGroupedRowsToXlsx(
          result.rows,
          result.headers,
          fileName,
          t('reports.sheetName'),
        )
      }
      toast.success(t('reports.toastExported'))
    } catch (error) {
      console.error(error)
      toast.error(t('reports.toastExportFailed'))
    }
  }

  return (
    <div className="space-y-6 text-start">
      <PageHeader
        title={t('reports.pageTitle')}
        description={t('reports.description')}
        actions={
          <Button type="button" onClick={handleExport}>
            <Download data-icon="inline-start" />
            {t('reports.exportExcel')}
          </Button>
        }
      />

      <Card>
        <CardContent className="space-y-3 py-4">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant={mode === 'builtin' ? 'default' : 'outline'}
            onClick={() => handleModeChange('builtin')}
          >
            {t('reports.modeBuiltin')}
          </Button>
          <Button
            type="button"
            size="sm"
            variant={mode === 'custom' ? 'default' : 'outline'}
            onClick={() => handleModeChange('custom')}
          >
            {t('reports.modeCustom')}
          </Button>
        </div>

        {mode === 'builtin' ? (
          <label className="block max-w-md space-y-1.5">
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
                  {presetLabel(preset, t)}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <p className="text-xs text-muted-foreground">
            {t('reports.customHint')}
          </p>
        )}
        </CardContent>
      </Card>

      {isCustom ? (
        <ReportColumnPicker
          selectedKeys={definition.columns}
          onChange={(columns) =>
            setDefinition((current) => ({ ...current, columns }))
          }
        />
      ) : null}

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

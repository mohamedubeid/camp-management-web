import type { ReactNode } from 'react'
import { Filter, RotateCcw } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import {
  filterFieldClassName,
  filterSelectClassName,
} from '@/components/forms/field-styles'
import {
  GENDER_OPTIONS,
  MARITAL_STATUS_OPTIONS,
} from '@/constants/demographics'
import type { FamilyReportFiltersState } from '@/features/reports/types/report-definition'
import type { Camp, Governorate, Section } from '@/types/entities'

function FilterField({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <label className="block min-w-0 space-y-1.5">
      <span className="text-xs font-medium text-sky-900/80 dark:text-sky-100/80">
        {label}
      </span>
      {children}
    </label>
  )
}

type ReportFiltersPanelProps = {
  filters: FamilyReportFiltersState
  onChange: (next: FamilyReportFiltersState) => void
  onReset: () => void
  camps: Camp[]
  sections: Section[]
  governorates: Governorate[]
}

export function ReportFiltersPanel({
  filters,
  onChange,
  onReset,
  camps,
  sections,
  governorates,
}: ReportFiltersPanelProps) {
  const { t } = useTranslation()

  const filteredSections = filters.campId
    ? sections.filter((section) => section.campId === filters.campId)
    : sections

  function update<K extends keyof FamilyReportFiltersState>(
    key: K,
    value: FamilyReportFiltersState[K],
  ) {
    const next = { ...filters, [key]: value }
    if (key === 'campId') {
      const section = sections.find((item) => item.id === filters.sectionId)
      if (section && value && section.campId !== value) {
        next.sectionId = ''
      }
    }
    onChange(next)
  }

  const triStateOptions = [
    { value: '', label: t('reports.filters.any') },
    { value: 'yes', label: t('common.yes') },
    { value: 'no', label: t('common.no') },
  ] as const

  return (
    <section className="space-y-3 rounded-xl border border-sky-500/20 bg-sky-500/[0.04] p-3 dark:bg-sky-500/10">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-sky-950 dark:text-sky-50">
          <Filter className="size-4" />
          {t('reports.filtersTitle')}
        </div>
        <Button type="button" variant="outline" size="sm" onClick={onReset}>
          <RotateCcw className="size-3.5" />
          {t('reports.resetFilters')}
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <FilterField label={t('common.camp')}>
          <select
            className={filterSelectClassName}
            value={filters.campId}
            onChange={(event) => update('campId', event.target.value)}
          >
            <option value="">{t('reports.filters.any')}</option>
            {camps.map((camp) => (
              <option key={camp.id} value={camp.id}>
                {camp.name}
              </option>
            ))}
          </select>
        </FilterField>

        <FilterField label={t('common.section')}>
          <select
            className={filterSelectClassName}
            value={filters.sectionId}
            onChange={(event) => update('sectionId', event.target.value)}
          >
            <option value="">{t('reports.filters.any')}</option>
            {filteredSections.map((section) => (
              <option key={section.id} value={section.id}>
                {section.name}
              </option>
            ))}
          </select>
        </FilterField>

        <FilterField label={t('reports.columns.governorate')}>
          <select
            className={filterSelectClassName}
            value={filters.governorateId}
            onChange={(event) => update('governorateId', event.target.value)}
          >
            <option value="">{t('reports.filters.any')}</option>
            {governorates.map((governorate) => (
              <option key={governorate.id} value={governorate.id}>
                {governorate.name}
              </option>
            ))}
          </select>
        </FilterField>

        <FilterField label={t('reports.columns.headGender')}>
          <select
            className={filterSelectClassName}
            value={filters.gender}
            onChange={(event) =>
              update('gender', event.target.value as typeof filters.gender)
            }
          >
            <option value="">{t('reports.filters.any')}</option>
            {GENDER_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.labelKey)}
              </option>
            ))}
          </select>
        </FilterField>

        <FilterField label={t('reports.columns.headMaritalStatus')}>
          <select
            className={filterSelectClassName}
            value={filters.maritalStatus}
            onChange={(event) =>
              update(
                'maritalStatus',
                event.target.value as typeof filters.maritalStatus,
              )
            }
          >
            <option value="">{t('reports.filters.any')}</option>
            {MARITAL_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.labelKey)}
              </option>
            ))}
          </select>
        </FilterField>

        <FilterField label={t('reports.columns.headName')}>
          <input
            className={filterFieldClassName}
            value={filters.headName}
            onChange={(event) => update('headName', event.target.value)}
            placeholder={t('reports.filters.searchPlaceholder')}
          />
        </FilterField>

        <FilterField label={t('reports.columns.headNationalId')}>
          <input
            className={filterFieldClassName}
            value={filters.headNationalId}
            onChange={(event) => update('headNationalId', event.target.value)}
            placeholder={t('reports.filters.searchPlaceholder')}
          />
        </FilterField>

        <FilterField label={t('reports.filters.minFamilySize')}>
          <input
            type="number"
            min={0}
            className={filterFieldClassName}
            value={filters.minFamilySize}
            onChange={(event) => update('minFamilySize', event.target.value)}
          />
        </FilterField>

        <FilterField label={t('reports.filters.maxFamilySize')}>
          <input
            type="number"
            min={0}
            className={filterFieldClassName}
            value={filters.maxFamilySize}
            onChange={(event) => update('maxFamilySize', event.target.value)}
          />
        </FilterField>

        {(
          [
            ['hasDisability', 'reports.columns.hasDisability'],
            ['hasChronicDisease', 'reports.columns.hasChronicDisease'],
            [
              'hasPregnantOrBreastfeeding',
              'reports.columns.pregnantOrBreastfeeding',
            ],
            ['isWomanHeaded', 'reports.columns.womanHeaded'],
          ] as const
        ).map(([key, labelKey]) => (
          <FilterField key={key} label={t(labelKey)}>
            <select
              className={filterSelectClassName}
              value={filters[key]}
              onChange={(event) =>
                update(key, event.target.value as FamilyReportFiltersState[typeof key])
              }
            >
              {triStateOptions.map((option) => (
                <option key={option.value || 'any'} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </FilterField>
        ))}
      </div>
    </section>
  )
}

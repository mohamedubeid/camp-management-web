import { useMemo, useState, type ReactNode } from 'react'
import { ChevronDown, ChevronUp, Filter, RotateCcw } from 'lucide-react'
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
import { memberNameSearchActiveFromState } from '@/features/family-query/matching-members'
import {
  EMPTY_FAMILY_FILTERS,
  type FamilyFiltersState,
} from '@/features/family-query/types'
import { FamilySizeRangeSlider } from '@/features/family-query/components/FamilySizeRangeSlider'
import type { Camp, City, Governorate, Section } from '@/types/entities'

function FilterField({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <label className="block min-w-0 space-y-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  )
}

const ADVANCED_KEYS = [
  'governorateId',
  'cityId',
  'maritalStatus',
  'hasDisability',
  'hasChronicDisease',
  'hasPregnantOrBreastfeeding',
  'isWomanHeaded',
  'hasElderly',
  'hasChildren',
  'minAge',
  'maxAge',
  'minAgeMonths',
  'maxAgeMonths',
  'minChildren',
  'minMales',
  'minFemales',
] as const satisfies readonly (keyof FamilyFiltersState)[]

type FamilyFiltersPanelProps = {
  filters: FamilyFiltersState
  onChange: (next: FamilyFiltersState) => void
  onReset: () => void
  camps?: Camp[]
  sections: Section[]
  governorates: Governorate[]
  cities?: City[]
  /** When false, hides the camp filter (e.g. single-camp family list). Default true. */
  showCampFilter?: boolean
  titleKey?: string
  resetKey?: string
  showMoreKey?: string
  showLessKey?: string
}

export function FamilyFiltersPanel({
  filters,
  onChange,
  onReset,
  camps = [],
  sections,
  governorates,
  cities = [],
  showCampFilter = true,
  titleKey = 'reports.filtersTitle',
  resetKey = 'reports.resetFilters',
  showMoreKey = 'reports.filtersShowMore',
  showLessKey = 'reports.filtersShowLess',
}: FamilyFiltersPanelProps) {
  const { t } = useTranslation()
  const activeAdvancedCount = useMemo(
    () =>
      ADVANCED_KEYS.filter(
        (key) => filters[key] !== EMPTY_FAMILY_FILTERS[key],
      ).length,
    [filters],
  )
  const [expanded, setExpanded] = useState(activeAdvancedCount > 0)

  const filteredSections = filters.campId
    ? sections.filter((section) => section.campId === filters.campId)
    : sections

  const filteredCities = filters.governorateId
    ? cities.filter((city) => city.governorateId === filters.governorateId)
    : cities

  const memberCriteriaActive = memberNameSearchActiveFromState(filters)

  function update<K extends keyof FamilyFiltersState>(
    key: K,
    value: FamilyFiltersState[K],
  ) {
    const next = { ...filters, [key]: value }
    if (key === 'campId') {
      const section = sections.find((item) => item.id === filters.sectionId)
      if (section && value && section.campId !== value) {
        next.sectionId = ''
      }
    }
    if (key === 'governorateId') {
      const city = cities.find((item) => item.id === filters.cityId)
      if (city && value && city.governorateId !== value) {
        next.cityId = ''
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
    <section className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Filter className="size-4 text-primary" />
          {t(titleKey)}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? (
              <ChevronUp className="size-3.5" />
            ) : (
              <ChevronDown className="size-3.5" />
            )}
            {expanded ? t(showLessKey) : t(showMoreKey)}
            {!expanded && activeAdvancedCount > 0 ? (
              <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary tabular-nums">
                {activeAdvancedCount}
              </span>
            ) : null}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={onReset}>
            <RotateCcw className="size-3.5" />
            {t(resetKey)}
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {showCampFilter ? (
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
        ) : null}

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

        <FilterField
          label={t(
            memberCriteriaActive
              ? 'reports.filters.headOrMatchingName'
              : 'reports.columns.headName',
          )}
        >
          <input
            className={filterFieldClassName}
            value={filters.headName}
            onChange={(event) => update('headName', event.target.value)}
            placeholder={t('reports.filters.searchPlaceholder')}
          />
        </FilterField>

        <FilterField
          label={t(
            memberCriteriaActive
              ? 'reports.filters.headOrMatchingNationalId'
              : 'reports.columns.headNationalId',
          )}
        >
          <input
            className={filterFieldClassName}
            value={filters.headNationalId}
            onChange={(event) => update('headNationalId', event.target.value)}
            placeholder={t('reports.filters.searchPlaceholder')}
          />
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

        <div className="min-w-0 sm:col-span-2 lg:col-span-2 xl:col-span-2">
          <FamilySizeRangeSlider
            minValue={filters.minFamilySize}
            maxValue={filters.maxFamilySize}
            onChange={(range) =>
              onChange({
                ...filters,
                minFamilySize: range.minFamilySize,
                maxFamilySize: range.maxFamilySize,
              })
            }
          />
        </div>

        {expanded ? (
          <>
            <FilterField label={t('families.fields.originGovernorate')}>
              <select
                className={filterSelectClassName}
                value={filters.governorateId}
                onChange={(event) =>
                  update('governorateId', event.target.value)
                }
              >
                <option value="">{t('reports.filters.any')}</option>
                {governorates.map((governorate) => (
                  <option key={governorate.id} value={governorate.id}>
                    {governorate.name}
                  </option>
                ))}
              </select>
            </FilterField>

            <FilterField label={t('families.fields.originCity')}>
              <select
                className={filterSelectClassName}
                value={filters.cityId}
                onChange={(event) => update('cityId', event.target.value)}
              >
                <option value="">{t('reports.filters.any')}</option>
                {filteredCities.map((city) => (
                  <option key={city.id} value={city.id}>
                    {city.name}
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

            {(
              [
                ['hasDisability', 'reports.columns.hasDisability'],
                ['hasChronicDisease', 'reports.columns.hasChronicDisease'],
                [
                  'hasPregnantOrBreastfeeding',
                  'reports.columns.pregnantOrBreastfeeding',
                ],
                ['isWomanHeaded', 'reports.columns.womanHeaded'],
                ['hasElderly', 'reports.filters.hasElderly'],
                ['hasChildren', 'reports.filters.hasChildren'],
              ] as const
            ).map(([key, labelKey]) => (
              <FilterField key={key} label={t(labelKey)}>
                <select
                  className={filterSelectClassName}
                  value={filters[key]}
                  onChange={(event) =>
                    update(
                      key,
                      event.target.value as FamilyFiltersState[typeof key],
                    )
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

            <FilterField label={t('reports.filters.minAge')}>
              <input
                type="number"
                min={0}
                className={filterFieldClassName}
                value={filters.minAge}
                onChange={(event) => update('minAge', event.target.value)}
                placeholder={t('reports.filters.ageFromPlaceholder')}
              />
            </FilterField>

            <FilterField label={t('reports.filters.maxAge')}>
              <input
                type="number"
                min={0}
                className={filterFieldClassName}
                value={filters.maxAge}
                onChange={(event) => update('maxAge', event.target.value)}
                placeholder={t('reports.filters.ageToPlaceholder')}
              />
            </FilterField>

            <FilterField label={t('reports.filters.minAgeMonths')}>
              <input
                type="number"
                min={0}
                className={filterFieldClassName}
                value={filters.minAgeMonths}
                onChange={(event) => update('minAgeMonths', event.target.value)}
                placeholder={t('reports.filters.ageMonthsFromPlaceholder')}
              />
            </FilterField>

            <FilterField label={t('reports.filters.maxAgeMonths')}>
              <input
                type="number"
                min={0}
                className={filterFieldClassName}
                value={filters.maxAgeMonths}
                onChange={(event) => update('maxAgeMonths', event.target.value)}
                placeholder={t('reports.filters.ageMonthsToPlaceholder')}
              />
            </FilterField>
          </>
        ) : null}
      </div>
    </section>
  )
}

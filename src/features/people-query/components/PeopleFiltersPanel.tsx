import { useMemo, useState, type ReactNode } from 'react'
import { ChevronDown, ChevronUp, Filter, RotateCcw } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { IdMultiSelectDropdown } from '@/components/forms/IdMultiSelectDropdown'
import {
  filterFieldClassName,
  filterSelectClassName,
} from '@/components/forms/field-styles'
import {
  FAMILY_ROLE_OPTIONS,
  GENDER_OPTIONS,
  MARITAL_STATUS_OPTIONS,
} from '@/constants/demographics'
import {
  EMPTY_PERSON_FILTERS,
  type PersonFiltersState,
} from '@/features/people-query/types'
import type {
  Camp,
  DisabilityType,
  Disease,
  Section,
  SpecialCondition,
} from '@/types/entities'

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
  'isHead',
  'maritalStatus',
  'minAge',
  'maxAge',
  'minAgeMonths',
  'maxAgeMonths',
  'occupation',
  'student',
  'isPregnant',
  'isBreastfeeding',
  'isDeceased',
  'hasDiseases',
  'hasDisabilities',
  'hasSpecialConditions',
  'diseaseIds',
  'disabilityTypeIds',
  'specialConditionId',
] as const satisfies readonly (keyof PersonFiltersState)[]

type PeopleFiltersPanelProps = {
  filters: PersonFiltersState
  onChange: (next: PersonFiltersState) => void
  onReset: () => void
  camps: Camp[]
  sections: Section[]
  diseases: Disease[]
  disabilityTypes: DisabilityType[]
  specialConditions: SpecialCondition[]
}

export function PeopleFiltersPanel({
  filters,
  onChange,
  onReset,
  camps,
  sections,
  diseases,
  disabilityTypes,
  specialConditions,
}: PeopleFiltersPanelProps) {
  const { t } = useTranslation()
  const activeAdvancedCount = useMemo(
    () =>
      ADVANCED_KEYS.filter((key) => {
        const current = filters[key]
        const empty = EMPTY_PERSON_FILTERS[key]
        if (Array.isArray(current) && Array.isArray(empty)) {
          return current.length > 0
        }
        return current !== empty
      }).length,
    [filters],
  )
  const [expanded, setExpanded] = useState(activeAdvancedCount > 0)

  const filteredSections = filters.campId
    ? sections.filter((section) => section.campId === filters.campId)
    : sections

  function update<K extends keyof PersonFiltersState>(
    key: K,
    value: PersonFiltersState[K],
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
    <section className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Filter className="size-4 text-primary" />
          {t('people.filtersTitle')}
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
            {expanded
              ? t('people.filtersShowLess')
              : t('people.filtersShowMore')}
            {!expanded && activeAdvancedCount > 0 ? (
              <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary tabular-nums">
                {activeAdvancedCount}
              </span>
            ) : null}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={onReset}>
            <RotateCcw className="size-3.5" />
            {t('people.clearFilters')}
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <FilterField label={t('people.columns.name')}>
          <input
            className={filterFieldClassName}
            value={filters.name}
            onChange={(event) => update('name', event.target.value)}
            placeholder={t('reports.filters.searchPlaceholder')}
          />
        </FilterField>

        <FilterField label={t('people.columns.nationalId')}>
          <input
            className={filterFieldClassName}
            value={filters.nationalId}
            onChange={(event) => update('nationalId', event.target.value)}
            placeholder={t('reports.filters.searchPlaceholder')}
          />
        </FilterField>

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

        <FilterField label={t('people.columns.role')}>
          <select
            className={filterSelectClassName}
            value={filters.familyRole}
            onChange={(event) =>
              update(
                'familyRole',
                event.target.value as PersonFiltersState['familyRole'],
              )
            }
          >
            <option value="">{t('reports.filters.any')}</option>
            {FAMILY_ROLE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.labelKey)}
              </option>
            ))}
          </select>
        </FilterField>

        <FilterField label={t('people.columns.gender')}>
          <select
            className={filterSelectClassName}
            value={filters.gender}
            onChange={(event) =>
              update('gender', event.target.value as PersonFiltersState['gender'])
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

        <FilterField label={t('people.filters.orphans')}>
          <select
            className={filterSelectClassName}
            value={filters.orphanStatus}
            onChange={(event) =>
              update(
                'orphanStatus',
                event.target.value as PersonFiltersState['orphanStatus'],
              )
            }
          >
            <option value="">{t('reports.filters.any')}</option>
            <option value="no_father">
              {t('people.filters.orphanNoFather')}
            </option>
            <option value="no_mother">
              {t('people.filters.orphanNoMother')}
            </option>
            <option value="no_parents">
              {t('people.filters.orphanNoParents')}
            </option>
          </select>
        </FilterField>

        {expanded ? (
          <>
            <FilterField label={t('people.columns.head')}>
              <select
                className={filterSelectClassName}
                value={filters.isHead}
                onChange={(event) =>
                  update(
                    'isHead',
                    event.target.value as PersonFiltersState['isHead'],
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

            <FilterField label={t('people.columns.maritalStatus')}>
              <select
                className={filterSelectClassName}
                value={filters.maritalStatus}
                onChange={(event) =>
                  update(
                    'maritalStatus',
                    event.target.value as PersonFiltersState['maritalStatus'],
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

            <FilterField label={t('people.filters.minAge')}>
              <input
                type="number"
                min={0}
                className={filterFieldClassName}
                value={filters.minAge}
                onChange={(event) => update('minAge', event.target.value)}
                placeholder="0"
              />
            </FilterField>

            <FilterField label={t('people.filters.maxAge')}>
              <input
                type="number"
                min={0}
                className={filterFieldClassName}
                value={filters.maxAge}
                onChange={(event) => update('maxAge', event.target.value)}
                placeholder="120"
              />
            </FilterField>

            <FilterField label={t('people.filters.minAgeMonths')}>
              <input
                type="number"
                min={0}
                className={filterFieldClassName}
                value={filters.minAgeMonths}
                onChange={(event) =>
                  update('minAgeMonths', event.target.value)
                }
                placeholder={t('reports.filters.ageMonthsFromPlaceholder')}
              />
            </FilterField>

            <FilterField label={t('people.filters.maxAgeMonths')}>
              <input
                type="number"
                min={0}
                className={filterFieldClassName}
                value={filters.maxAgeMonths}
                onChange={(event) =>
                  update('maxAgeMonths', event.target.value)
                }
                placeholder={t('reports.filters.ageMonthsToPlaceholder')}
              />
            </FilterField>

            <FilterField label={t('people.columns.occupation')}>
              <input
                className={filterFieldClassName}
                value={filters.occupation}
                onChange={(event) => update('occupation', event.target.value)}
                placeholder={t('reports.filters.searchPlaceholder')}
              />
            </FilterField>

            {(
              [
                ['student', 'people.columns.student'],
                ['isPregnant', 'people.columns.pregnant'],
                ['isBreastfeeding', 'people.columns.breastfeeding'],
                ['isDeceased', 'people.columns.deceased'],
                ['hasDiseases', 'people.columns.diseases'],
                ['hasDisabilities', 'people.columns.disabilities'],
                ['hasSpecialConditions', 'people.columns.specialConditions'],
              ] as const
            ).map(([key, labelKey]) => (
              <FilterField key={key} label={t(labelKey)}>
                <select
                  className={filterSelectClassName}
                  value={filters[key]}
                  onChange={(event) =>
                    update(
                      key,
                      event.target.value as PersonFiltersState[typeof key],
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

            <FilterField label={t('people.filters.specificDisease')}>
              <IdMultiSelectDropdown
                options={diseases}
                value={filters.diseaseIds}
                onChange={(next) => update('diseaseIds', next)}
              />
            </FilterField>

            <FilterField label={t('people.filters.specificDisability')}>
              <IdMultiSelectDropdown
                options={disabilityTypes}
                value={filters.disabilityTypeIds}
                onChange={(next) => update('disabilityTypeIds', next)}
              />
            </FilterField>

            <FilterField label={t('people.filters.specificCondition')}>
              <select
                className={filterSelectClassName}
                value={filters.specialConditionId}
                onChange={(event) =>
                  update('specialConditionId', event.target.value)
                }
              >
                <option value="">{t('reports.filters.any')}</option>
                {specialConditions.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </FilterField>
          </>
        ) : null}
      </div>
    </section>
  )
}

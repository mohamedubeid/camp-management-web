import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { BookOpen } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { useUiStore } from '@/app/store/ui-store'
import { Button } from '@/components/ui/button'
import { ROUTES } from '@/constants/routes'
import { CampsManager } from '@/features/settings/components/CampsManager'
import { GovernorateCityManager } from '@/features/settings/components/GovernorateCityManager'
import { NamedLookupManager } from '@/features/settings/components/NamedLookupManager'
import {
  DEFAULT_SETTINGS_TAB,
  SETTINGS_TABS,
  SETTINGS_TAB_LABEL_KEYS,
  isSettingsTabId,
  type SettingsTabId,
} from '@/features/settings/constants'
import {
  useDisabilityTypes,
  useDiseases,
  useLookupMutations,
  useSpecialConditions,
} from '@/hooks/useLookups'
import { type Locale } from '@/lib/i18n'
import { cn } from '@/lib/utils'

const LOOKUP_TABS = new Set<SettingsTabId>([
  'locations',
  'diseases',
  'disabilities',
  'conditions',
])

export function SettingsPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { tab: tabParam } = useParams<{ tab: string }>()
  const locale = useUiStore((state) => state.locale)
  const setLocale = useUiStore((state) => state.setLocale)
  const mutations = useLookupMutations()
  const { diseases, isLoading: diseasesLoading } = useDiseases()
  const { disabilityTypes, isLoading: disabilitiesLoading } =
    useDisabilityTypes()
  const { specialConditions, isLoading: conditionsLoading } =
    useSpecialConditions()

  if (!isSettingsTabId(tabParam)) {
    return (
      <Navigate to={ROUTES.settingsTab(DEFAULT_SETTINGS_TAB)} replace />
    )
  }

  const tab = tabParam
  const totalSeeded =
    (mutations.seedResult?.governoratesAdded ?? 0) +
    (mutations.seedResult?.citiesAdded ?? 0) +
    (mutations.seedResult?.diseasesAdded ?? 0) +
    (mutations.seedResult?.disabilityTypesAdded ?? 0) +
    (mutations.seedResult?.specialConditionsAdded ?? 0)

  const showSeed = LOOKUP_TABS.has(tab)

  const languageOptions: { id: Locale; label: string }[] = [
    { id: 'ar', label: t('common.arabic') },
    { id: 'en', label: t('common.english') },
  ]

  function setTab(next: SettingsTabId) {
    navigate(ROUTES.settingsTab(next))
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 text-start">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            {t('settings.pageTitle')}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t('settings.description')}
          </p>
        </div>
        {showSeed ? (
          <Button
            type="button"
            variant="outline"
            disabled={mutations.isSaving}
            onClick={() => void mutations.seedLookups()}
          >
            <BookOpen data-icon="inline-start" />
            {t('settings.seedDemo')}
          </Button>
        ) : null}
      </div>

      <section className="space-y-3 rounded-xl border border-border p-4">
        <div className="space-y-1">
          <h2 className="text-sm font-semibold tracking-tight">
            {t('settings.languageTitle')}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t('settings.languageDescription')}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {languageOptions.map((option) => (
            <Button
              key={option.id}
              type="button"
              size="sm"
              variant={locale === option.id ? 'default' : 'outline'}
              className={cn(locale === option.id && 'pointer-events-none')}
              onClick={() => setLocale(option.id)}
            >
              {option.label}
            </Button>
          ))}
        </div>
      </section>

      {showSeed && mutations.error ? (
        <p className="text-sm text-destructive">{mutations.error}</p>
      ) : null}

      {showSeed && mutations.seedResult ? (
        <p className="text-sm text-emerald-700 dark:text-emerald-400">
          {totalSeeded === 0
            ? t('settings.seedNothingNew')
            : t('settings.seedSuccess', {
                governorates: mutations.seedResult.governoratesAdded,
                cities: mutations.seedResult.citiesAdded,
                diseases: mutations.seedResult.diseasesAdded,
                disabilityTypes: mutations.seedResult.disabilityTypesAdded,
                specialConditions: mutations.seedResult.specialConditionsAdded,
              })}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {SETTINGS_TABS.map((id) => (
          <Button
            key={id}
            type="button"
            size="sm"
            variant={tab === id ? 'default' : 'outline'}
            className={cn(tab === id && 'pointer-events-none')}
            onClick={() => setTab(id)}
          >
            {t(SETTINGS_TAB_LABEL_KEYS[id])}
          </Button>
        ))}
      </div>

      {tab === 'camps' ? <CampsManager /> : null}

      {tab === 'locations' ? (
        <GovernorateCityManager mutations={mutations} />
      ) : null}

      {tab === 'diseases' ? (
        <NamedLookupManager
          title={t('settings.lookups.diseasesTitle')}
          description={t('settings.lookups.diseasesDescription')}
          items={diseases}
          isLoading={diseasesLoading}
          isSaving={mutations.isSaving}
          onCreate={mutations.createDisease}
          onUpdate={mutations.updateDisease}
          onDelete={mutations.deleteDisease}
        />
      ) : null}

      {tab === 'disabilities' ? (
        <NamedLookupManager
          title={t('settings.lookups.disabilitiesTitle')}
          description={t('settings.lookups.disabilitiesDescription')}
          items={disabilityTypes}
          isLoading={disabilitiesLoading}
          isSaving={mutations.isSaving}
          onCreate={mutations.createDisabilityType}
          onUpdate={mutations.updateDisabilityType}
          onDelete={mutations.deleteDisabilityType}
        />
      ) : null}

      {tab === 'conditions' ? (
        <NamedLookupManager
          title={t('settings.lookups.conditionsTitle')}
          description={t('settings.lookups.conditionsDescription')}
          items={specialConditions}
          isLoading={conditionsLoading}
          isSaving={mutations.isSaving}
          onCreate={mutations.createSpecialCondition}
          onUpdate={mutations.updateSpecialCondition}
          onDelete={mutations.deleteSpecialCondition}
        />
      ) : null}
    </div>
  )
}

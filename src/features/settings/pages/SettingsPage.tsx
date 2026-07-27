import { useState } from 'react'
import { BookOpen } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { CampsManager } from '@/features/settings/components/CampsManager'
import { GovernorateCityManager } from '@/features/settings/components/GovernorateCityManager'
import { NamedLookupManager } from '@/features/settings/components/NamedLookupManager'
import {
  useDisabilityTypes,
  useDiseases,
  useLookupMutations,
  useSpecialConditions,
} from '@/hooks/useLookups'
import { cn } from '@/lib/utils'

type TabId =
  | 'camps'
  | 'locations'
  | 'diseases'
  | 'disabilities'
  | 'conditions'

const TABS: { id: TabId; label: string }[] = [
  { id: 'camps', label: 'Camps & sections' },
  { id: 'locations', label: 'Locations' },
  { id: 'diseases', label: 'Diseases' },
  { id: 'disabilities', label: 'Disabilities' },
  { id: 'conditions', label: 'Special conditions' },
]

const LOOKUP_TABS = new Set<TabId>([
  'locations',
  'diseases',
  'disabilities',
  'conditions',
])

export function SettingsPage() {
  const [tab, setTab] = useState<TabId>('camps')
  const mutations = useLookupMutations()
  const { diseases, isLoading: diseasesLoading } = useDiseases()
  const { disabilityTypes, isLoading: disabilitiesLoading } =
    useDisabilityTypes()
  const { specialConditions, isLoading: conditionsLoading } =
    useSpecialConditions()

  const totalSeeded =
    (mutations.seedResult?.governoratesAdded ?? 0) +
    (mutations.seedResult?.citiesAdded ?? 0) +
    (mutations.seedResult?.diseasesAdded ?? 0) +
    (mutations.seedResult?.disabilityTypesAdded ?? 0) +
    (mutations.seedResult?.specialConditionsAdded ?? 0)

  const showSeed = LOOKUP_TABS.has(tab)

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 text-left">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
          <p className="text-sm text-muted-foreground">
            Manage camps, sections, and reference lists used across the app.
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
            Seed demo data
          </Button>
        ) : null}
      </div>

      {showSeed && mutations.error ? (
        <p className="text-sm text-destructive">{mutations.error}</p>
      ) : null}

      {showSeed && mutations.seedResult ? (
        <p className="text-sm text-emerald-700 dark:text-emerald-400">
          {totalSeeded === 0
            ? 'Reference tables already had data — nothing new was added.'
            : `Seeded ${mutations.seedResult.governoratesAdded} governorates, ${mutations.seedResult.citiesAdded} cities, ${mutations.seedResult.diseasesAdded} diseases, ${mutations.seedResult.disabilityTypesAdded} disability types, ${mutations.seedResult.specialConditionsAdded} special conditions.`}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {TABS.map((item) => (
          <Button
            key={item.id}
            type="button"
            size="sm"
            variant={tab === item.id ? 'default' : 'outline'}
            className={cn(tab === item.id && 'pointer-events-none')}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </Button>
        ))}
      </div>

      {tab === 'camps' ? <CampsManager /> : null}

      {tab === 'locations' ? (
        <GovernorateCityManager mutations={mutations} />
      ) : null}

      {tab === 'diseases' ? (
        <NamedLookupManager
          title="Diseases"
          description="Link diseases to people from the family page."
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
          title="Disability types"
          description="Standard disability categories for person records."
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
          title="Special conditions"
          description="Vulnerability / special situation tags for people."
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

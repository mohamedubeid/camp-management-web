import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { confirm } from '@/components/confirm-dialog'
import {
  fieldClassName,
  selectClassName,
} from '@/components/forms/field-styles'
import { useCities, useGovernorates } from '@/hooks/useLookups'
import type { useLookupMutations } from '@/hooks/useLookups'
import { translateMessage } from '@/lib/i18n'

type Mutations = ReturnType<typeof useLookupMutations>

interface GovernorateCityManagerProps {
  mutations: Mutations
}

export function GovernorateCityManager({
  mutations,
}: GovernorateCityManagerProps) {
  const { t } = useTranslation()
  const { governorates, isLoading: govLoading } = useGovernorates()
  const [selectedGovernorateId, setSelectedGovernorateId] = useState('')
  const activeGovernorateId =
    selectedGovernorateId || governorates[0]?.id || ''
  const { cities, isLoading: cityLoading } = useCities(
    activeGovernorateId || undefined,
  )

  const [govName, setGovName] = useState('')
  const [cityName, setCityName] = useState('')
  const [editingGovId, setEditingGovId] = useState<string | null>(null)
  const [editingGovName, setEditingGovName] = useState('')
  const [editingCityId, setEditingCityId] = useState<string | null>(null)
  const [editingCityName, setEditingCityName] = useState('')

  function toastLookupError(err: unknown) {
    const message =
      err instanceof Error ? err.message : 'common.errors.lookupOperation'
    toast.error(translateMessage(t, message))
  }

  async function handleDeleteGovernorate(id: string, name: string) {
    const ok = await confirm({
      title: t('common.confirmDeleteNamedTitle'),
      description: t('common.confirmDeleteNamedDescription', { name }),
      confirmLabel: t('common.delete'),
      variant: 'destructive',
      icon: 'trash',
    })
    if (!ok) return
    try {
      await mutations.deleteGovernorate(id)
      toast.success(t('common.toast.deleted'))
    } catch (err) {
      toastLookupError(err)
    }
  }

  async function handleDeleteCity(id: string, name: string) {
    const ok = await confirm({
      title: t('common.confirmDeleteNamedTitle'),
      description: t('common.confirmDeleteNamedDescription', { name }),
      confirmLabel: t('common.delete'),
      variant: 'destructive',
      icon: 'trash',
    })
    if (!ok) return
    try {
      await mutations.deleteCity(id)
      toast.success(t('common.toast.deleted'))
    } catch (err) {
      toastLookupError(err)
    }
  }

  return (
    <div className="space-y-6 text-start">
      <section className="space-y-4 rounded-xl border border-border bg-card p-4 shadow-xs">
        <div>
          <h2 className="text-sm font-medium">
            {t('settings.locations.governoratesTitle')}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t('settings.locations.governoratesHint')}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            className={`${fieldClassName} max-w-sm flex-1`}
            placeholder={t('settings.locations.newGovernorate')}
            value={govName}
            onChange={(event) => setGovName(event.target.value)}
          />
          <Button
            type="button"
            disabled={mutations.isSaving || !govName.trim()}
            onClick={() => {
              void mutations
                .createGovernorate(govName.trim())
                .then(() => {
                  setGovName('')
                  toast.success(t('common.toast.created'))
                })
                .catch(toastLookupError)
            }}
          >
            {t('settings.locations.addGovernorate')}
          </Button>
        </div>

        {govLoading ? (
          <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {governorates.map((row) => (
              <li
                key={row.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
              >
                {editingGovId === row.id ? (
                  <div className="flex min-w-0 flex-1 flex-wrap gap-2">
                    <input
                      className={`${fieldClassName} max-w-sm flex-1`}
                      value={editingGovName}
                      onChange={(event) => setEditingGovName(event.target.value)}
                    />
                    <Button
                      type="button"
                      size="sm"
                      disabled={mutations.isSaving || !editingGovName.trim()}
                      onClick={() => {
                        void mutations
                          .updateGovernorate(row.id, editingGovName.trim())
                          .then(() => {
                            setEditingGovId(null)
                            setEditingGovName('')
                            toast.success(t('common.toast.updated'))
                          })
                          .catch(toastLookupError)
                      }}
                    >
                      {t('common.save')}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditingGovId(null)
                        setEditingGovName('')
                      }}
                    >
                      {t('common.cancel')}
                    </Button>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      className={`text-start text-sm font-medium hover:underline ${
                        activeGovernorateId === row.id ? 'text-foreground' : ''
                      }`}
                      onClick={() => setSelectedGovernorateId(row.id)}
                    >
                      {row.name}
                    </button>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingGovId(row.id)
                          setEditingGovName(row.name)
                        }}
                      >
                        {t('common.edit')}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        disabled={mutations.isSaving}
                        onClick={() =>
                          void handleDeleteGovernorate(row.id, row.name)
                        }
                      >
                        {t('common.delete')}
                      </Button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-4 rounded-xl border border-border bg-card p-4 shadow-xs">
        <div>
          <h2 className="text-sm font-medium">
            {t('settings.locations.citiesTitle')}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t('settings.locations.citiesHint')}
          </p>
        </div>

        <label className="block max-w-sm space-y-1.5 text-sm">
          <span className="font-medium">
            {t('settings.locations.governorate')}
          </span>
          <select
            className={selectClassName}
            value={activeGovernorateId}
            onChange={(event) => setSelectedGovernorateId(event.target.value)}
          >
            <option value="">{t('settings.locations.selectGovernorate')}</option>
            {governorates.map((row) => (
              <option key={row.id} value={row.id}>
                {row.name}
              </option>
            ))}
          </select>
        </label>

        <div className="flex flex-wrap gap-2">
          <input
            className={`${fieldClassName} max-w-sm flex-1`}
            placeholder={t('settings.locations.newCity')}
            value={cityName}
            disabled={!activeGovernorateId}
            onChange={(event) => setCityName(event.target.value)}
          />
          <Button
            type="button"
            disabled={
              mutations.isSaving || !cityName.trim() || !activeGovernorateId
            }
            onClick={() => {
              void mutations
                .createCity(activeGovernorateId, cityName.trim())
                .then(() => {
                  setCityName('')
                  toast.success(t('common.toast.created'))
                })
                .catch(toastLookupError)
            }}
          >
            {t('settings.locations.addCity')}
          </Button>
        </div>

        {cityLoading ? (
          <p className="text-sm text-muted-foreground">
            {t('settings.locations.loadingCities')}
          </p>
        ) : !activeGovernorateId ? (
          <p className="text-sm text-muted-foreground">
            {t('settings.locations.selectGovernorateHint')}
          </p>
        ) : cities.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t('settings.locations.emptyCities')}
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {cities.map((row) => (
              <li
                key={row.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
              >
                {editingCityId === row.id ? (
                  <div className="flex min-w-0 flex-1 flex-wrap gap-2">
                    <input
                      className={`${fieldClassName} max-w-sm flex-1`}
                      value={editingCityName}
                      onChange={(event) =>
                        setEditingCityName(event.target.value)
                      }
                    />
                    <Button
                      type="button"
                      size="sm"
                      disabled={mutations.isSaving || !editingCityName.trim()}
                      onClick={() => {
                        void mutations
                          .updateCity(row.id, editingCityName.trim())
                          .then(() => {
                            setEditingCityId(null)
                            setEditingCityName('')
                            toast.success(t('common.toast.updated'))
                          })
                          .catch(toastLookupError)
                      }}
                    >
                      {t('common.save')}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditingCityId(null)
                        setEditingCityName('')
                      }}
                    >
                      {t('common.cancel')}
                    </Button>
                  </div>
                ) : (
                  <>
                    <span className="text-sm font-medium">{row.name}</span>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingCityId(row.id)
                          setEditingCityName(row.name)
                        }}
                      >
                        {t('common.edit')}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        disabled={mutations.isSaving}
                        onClick={() => void handleDeleteCity(row.id, row.name)}
                      >
                        {t('common.delete')}
                      </Button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

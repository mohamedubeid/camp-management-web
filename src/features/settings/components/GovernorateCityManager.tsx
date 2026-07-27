import { useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  fieldClassName,
  selectClassName,
} from '@/components/forms/field-styles'
import { useCities, useGovernorates } from '@/hooks/useLookups'
import type { useLookupMutations } from '@/hooks/useLookups'

type Mutations = ReturnType<typeof useLookupMutations>

interface GovernorateCityManagerProps {
  mutations: Mutations
}

export function GovernorateCityManager({
  mutations,
}: GovernorateCityManagerProps) {
  const { governorates, isLoading: govLoading } = useGovernorates()
  const [selectedGovernorateId, setSelectedGovernorateId] = useState('')
  const { cities, isLoading: cityLoading } = useCities(
    selectedGovernorateId || undefined,
  )

  const [govName, setGovName] = useState('')
  const [cityName, setCityName] = useState('')
  const [editingGovId, setEditingGovId] = useState<string | null>(null)
  const [editingGovName, setEditingGovName] = useState('')
  const [editingCityId, setEditingCityId] = useState<string | null>(null)
  const [editingCityName, setEditingCityName] = useState('')

  const activeGovernorateId =
    selectedGovernorateId || governorates[0]?.id || ''

  return (
    <div className="space-y-6 text-left">
      <section className="space-y-4 rounded-xl border border-border p-4">
        <div>
          <h2 className="text-sm font-medium">Governorates</h2>
          <p className="text-sm text-muted-foreground">
            Used for family origin location.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            className={`${fieldClassName} max-w-sm flex-1`}
            placeholder="New governorate"
            value={govName}
            onChange={(event) => setGovName(event.target.value)}
          />
          <Button
            type="button"
            disabled={mutations.isSaving || !govName.trim()}
            onClick={() => {
              void mutations.createGovernorate(govName.trim()).then(() => {
                setGovName('')
              })
            }}
          >
            Add governorate
          </Button>
        </div>

        {govLoading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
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
                          })
                      }}
                    >
                      Save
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
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      className={`text-left text-sm font-medium hover:underline ${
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
                        Edit
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        disabled={mutations.isSaving}
                        onClick={() => {
                          const ok = window.confirm(`Delete “${row.name}”?`)
                          if (ok) void mutations.deleteGovernorate(row.id)
                        }}
                      >
                        Delete
                      </Button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-4 rounded-xl border border-border p-4">
        <div>
          <h2 className="text-sm font-medium">Cities</h2>
          <p className="text-sm text-muted-foreground">
            Cities belong to a governorate.
          </p>
        </div>

        <label className="block max-w-sm space-y-1.5 text-sm">
          <span className="font-medium">Governorate</span>
          <select
            className={selectClassName}
            value={activeGovernorateId}
            onChange={(event) => setSelectedGovernorateId(event.target.value)}
          >
            <option value="">Select governorate</option>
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
            placeholder="New city"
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
                .then(() => setCityName(''))
            }}
          >
            Add city
          </Button>
        </div>

        {cityLoading ? (
          <p className="text-sm text-muted-foreground">Loading cities…</p>
        ) : !activeGovernorateId ? (
          <p className="text-sm text-muted-foreground">
            Select a governorate to manage cities.
          </p>
        ) : cities.length === 0 ? (
          <p className="text-sm text-muted-foreground">No cities yet.</p>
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
                          })
                      }}
                    >
                      Save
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
                      Cancel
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
                        Edit
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        disabled={mutations.isSaving}
                        onClick={() => {
                          const ok = window.confirm(`Delete “${row.name}”?`)
                          if (ok) void mutations.deleteCity(row.id)
                        }}
                      >
                        Delete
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

import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import {
  fieldClassName,
  selectClassName,
} from '@/components/forms/field-styles'
import { personDisplayName } from '@/constants/demographics'
import { ROUTES } from '@/constants/routes'
import {
  useDisabilityTypes,
  useDiseases,
  useSpecialConditions,
} from '@/hooks/useLookups'
import { usePersonHealth } from '@/hooks/usePersonHealth'
import type { Person } from '@/types/entities'

interface PersonHealthPanelProps {
  person: Person
  onClose: () => void
}

export function PersonHealthPanel({ person, onClose }: PersonHealthPanelProps) {
  const { diseases: diseaseOptions } = useDiseases()
  const { disabilityTypes } = useDisabilityTypes()
  const { specialConditions: conditionOptions } = useSpecialConditions()
  const health = usePersonHealth(person.id)

  const [diseaseId, setDiseaseId] = useState('')
  const [disabilityId, setDisabilityId] = useState('')
  const [conditionId, setConditionId] = useState('')
  const [conditionNotes, setConditionNotes] = useState('')

  const linkedDiseaseIds = useMemo(
    () => new Set(health.diseases.map((row) => row.diseaseId)),
    [health.diseases],
  )
  const linkedDisabilityIds = useMemo(
    () => new Set(health.disabilities.map((row) => row.disabilityTypeId)),
    [health.disabilities],
  )
  const linkedConditionIds = useMemo(
    () => new Set(health.specialConditions.map((row) => row.specialConditionId)),
    [health.specialConditions],
  )

  const availableDiseases = diseaseOptions.filter(
    (row) => !linkedDiseaseIds.has(row.id),
  )
  const availableDisabilities = disabilityTypes.filter(
    (row) => !linkedDisabilityIds.has(row.id),
  )
  const availableConditions = conditionOptions.filter(
    (row) => !linkedConditionIds.has(row.id),
  )

  const diseaseName = (id: string) =>
    diseaseOptions.find((row) => row.id === id)?.name ?? id
  const disabilityName = (id: string) =>
    disabilityTypes.find((row) => row.id === id)?.name ?? id
  const conditionName = (id: string) =>
    conditionOptions.find((row) => row.id === id)?.name ?? id

  const lookupsEmpty =
    diseaseOptions.length === 0 &&
    disabilityTypes.length === 0 &&
    conditionOptions.length === 0

  return (
    <section className="space-y-5 rounded-xl border border-border p-4 text-left">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-medium">
            Health links — {personDisplayName(person)}
          </h3>
          <p className="text-sm text-muted-foreground">
            Attach diseases, disabilities, and special conditions from Settings.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={onClose}>
          Close
        </Button>
      </div>

      {lookupsEmpty ? (
        <p className="text-sm text-muted-foreground">
          No health reference data yet.{' '}
          <Link to={ROUTES.settings} className="underline">
            Seed or manage in Settings
          </Link>
          .
        </p>
      ) : null}

      {health.error ? (
        <p className="text-sm text-destructive">{health.error}</p>
      ) : null}

      <div className="space-y-3">
        <h4 className="text-sm font-medium">Diseases</h4>
        <div className="flex flex-wrap gap-2">
          <select
            className={`${selectClassName} max-w-xs`}
            value={diseaseId}
            onChange={(event) => setDiseaseId(event.target.value)}
          >
            <option value="">Select disease</option>
            {availableDiseases.map((row) => (
              <option key={row.id} value={row.id}>
                {row.name}
              </option>
            ))}
          </select>
          <Button
            type="button"
            size="sm"
            disabled={!diseaseId || health.isSaving}
            onClick={() => {
              void health.addDisease(diseaseId).then(() => setDiseaseId(''))
            }}
          >
            Add
          </Button>
        </div>
        <LinkList
          emptyLabel="No diseases linked."
          items={health.diseases.map((row) => ({
            id: row.diseaseId,
            label: diseaseName(row.diseaseId),
          }))}
          onRemove={(id) => void health.removeDisease(id)}
          disabled={health.isSaving}
        />
      </div>

      <div className="space-y-3">
        <h4 className="text-sm font-medium">Disabilities</h4>
        <div className="flex flex-wrap gap-2">
          <select
            className={`${selectClassName} max-w-xs`}
            value={disabilityId}
            onChange={(event) => setDisabilityId(event.target.value)}
          >
            <option value="">Select disability</option>
            {availableDisabilities.map((row) => (
              <option key={row.id} value={row.id}>
                {row.name}
              </option>
            ))}
          </select>
          <Button
            type="button"
            size="sm"
            disabled={!disabilityId || health.isSaving}
            onClick={() => {
              void health
                .addDisability(disabilityId)
                .then(() => setDisabilityId(''))
            }}
          >
            Add
          </Button>
        </div>
        <LinkList
          emptyLabel="No disabilities linked."
          items={health.disabilities.map((row) => ({
            id: row.disabilityTypeId,
            label: disabilityName(row.disabilityTypeId),
          }))}
          onRemove={(id) => void health.removeDisability(id)}
          disabled={health.isSaving}
        />
      </div>

      <div className="space-y-3">
        <h4 className="text-sm font-medium">Special conditions</h4>
        <div className="flex flex-wrap gap-2">
          <select
            className={`${selectClassName} max-w-xs`}
            value={conditionId}
            onChange={(event) => setConditionId(event.target.value)}
          >
            <option value="">Select condition</option>
            {availableConditions.map((row) => (
              <option key={row.id} value={row.id}>
                {row.name}
              </option>
            ))}
          </select>
          <input
            className={`${fieldClassName} max-w-xs`}
            placeholder="Optional notes"
            value={conditionNotes}
            onChange={(event) => setConditionNotes(event.target.value)}
          />
          <Button
            type="button"
            size="sm"
            disabled={!conditionId || health.isSaving}
            onClick={() => {
              void health
                .addSpecialCondition(conditionId, conditionNotes.trim() || null)
                .then(() => {
                  setConditionId('')
                  setConditionNotes('')
                })
            }}
          >
            Add
          </Button>
        </div>
        <LinkList
          emptyLabel="No special conditions linked."
          items={health.specialConditions.map((row) => ({
            id: row.specialConditionId,
            label: `${conditionName(row.specialConditionId)}${
              row.notes?.trim() ? ` — ${row.notes.trim()}` : ''
            }`,
          }))}
          onRemove={(id) => void health.removeSpecialCondition(id)}
          disabled={health.isSaving}
        />
      </div>
    </section>
  )
}

function LinkList({
  items,
  emptyLabel,
  onRemove,
  disabled,
}: {
  items: { id: string; label: string }[]
  emptyLabel: string
  onRemove: (id: string) => void
  disabled?: boolean
}) {
  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">{emptyLabel}</p>
  }

  return (
    <ul className="divide-y divide-border rounded-lg border border-border">
      {items.map((item) => (
        <li
          key={item.id}
          className="flex items-center justify-between gap-2 px-3 py-2 text-sm"
        >
          <span>{item.label}</span>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={disabled}
            onClick={() => onRemove(item.id)}
          >
            Remove
          </Button>
        </li>
      ))}
    </ul>
  )
}

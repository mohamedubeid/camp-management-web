import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { Button } from '@/components/ui/button'
import {
  fieldClassName,
  selectClassName,
  textareaClassName,
} from '@/components/forms/field-styles'
import {
  familyFormSchema,
  type FamilyFormValues,
} from '@/features/families/schemas/family.schema'
import { useCamps } from '@/hooks/useCamps'
import { useSections } from '@/hooks/useSections'
import { useCities, useGovernorates } from '@/hooks/useLookups'
import { personDisplayName } from '@/constants/demographics'
import type { Family, Person } from '@/types/entities'

interface FamilyFormProps {
  initial?: Family | null
  members?: Person[]
  submitLabel?: string
  onSubmit: (values: FamilyFormValues) => Promise<void>
  onCancel?: () => void
  isSaving?: boolean
  /** When creating, hide head select until members exist. */
  showHeadSelect?: boolean
}

export function FamilyForm({
  initial,
  members = [],
  submitLabel = 'Save family',
  onSubmit,
  onCancel,
  isSaving = false,
  showHeadSelect = true,
}: FamilyFormProps) {
  const { camps } = useCamps()
  const { sections } = useSections()
  const { governorates } = useGovernorates()

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<FamilyFormValues>({
    resolver: zodResolver(familyFormSchema),
    defaultValues: {
      sectionId: initial?.sectionId ?? '',
      phone: initial?.phone ?? '',
      alternatePhone: initial?.alternatePhone ?? '',
      originalGovernorateId: initial?.originalGovernorateId ?? '',
      originalCityId: initial?.originalCityId ?? '',
      originalAddressDetails: initial?.originalAddressDetails ?? '',
      notes: initial?.notes ?? '',
      headPersonId: initial?.headPersonId ?? '',
    },
  })

  const sectionId = useWatch({ control, name: 'sectionId' })
  const governorateId = useWatch({ control, name: 'originalGovernorateId' })
  const cityId = useWatch({ control, name: 'originalCityId' })
  const headPersonId = useWatch({ control, name: 'headPersonId' })
  const { cities } = useCities(governorateId || undefined)

  const sectionCampId =
    sections.find((section) => section.id === (sectionId || initial?.sectionId))
      ?.campId ?? ''
  const [campId, setCampId] = useState(sectionCampId)
  const sectionsForCamp = sections.filter((section) => section.campId === campId)
  // Product currently runs with a single camp — keep the picker locked when that is true.
  const campSelectDisabled = camps.length <= 1

  // useLiveQuery returns undefined on the first render, so section options appear
  // one tick later. Keep campId + select values in sync once data is ready.
  useEffect(() => {
    if (sectionCampId) {
      setCampId(sectionCampId)
      return
    }
    if (!initial && camps[0]) {
      setCampId((current) => current || camps[0].id)
    }
  }, [sectionCampId, camps, initial])

  useEffect(() => {
    if (!initial) return

    if (
      initial.sectionId &&
      sections.some((section) => section.id === initial.sectionId)
    ) {
      setValue('sectionId', initial.sectionId)
    }

    if (
      initial.originalCityId &&
      cities.some((city) => city.id === initial.originalCityId)
    ) {
      setValue('originalCityId', initial.originalCityId)
    }

    if (
      initial.headPersonId &&
      members.some((member) => member.id === initial.headPersonId)
    ) {
      setValue('headPersonId', initial.headPersonId)
    }
  }, [initial, sections, cities, members, setValue])

  useEffect(() => {
    if (!governorateId) {
      setValue('originalCityId', '')
    }
  }, [governorateId, setValue])

  return (
    <form
      onSubmit={handleSubmit(async (values) => {
        await onSubmit(values)
      })}
      className="space-y-4 text-left"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">Camp</span>
          <select
            className={selectClassName}
            value={campId}
            disabled={campSelectDisabled}
            onChange={(event) => {
              setCampId(event.target.value)
              setValue('sectionId', '', { shouldValidate: true })
            }}
          >
            <option value="">Select camp</option>
            {camps.map((camp) => (
              <option key={camp.id} value={camp.id}>
                {camp.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">Section</span>
          <select
            className={selectClassName}
            {...register('sectionId')}
            value={sectionId}
            onChange={(event) =>
              setValue('sectionId', event.target.value, { shouldValidate: true })
            }
          >
            <option value="">Select section</option>
            {sectionsForCamp.map((section) => (
              <option key={section.id} value={section.id}>
                {section.name}
                {section.code ? ` (${section.code})` : ''}
              </option>
            ))}
          </select>
          {errors.sectionId ? (
            <p className="text-sm text-destructive">{errors.sectionId.message}</p>
          ) : null}
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">Phone</span>
          <input type="tel" className={fieldClassName} {...register('phone')} />
        </label>
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">Alternate phone</span>
          <input
            type="tel"
            className={fieldClassName}
            {...register('alternatePhone')}
          />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">Origin governorate</span>
          <select
            className={selectClassName}
            {...register('originalGovernorateId')}
          >
            <option value="">Not set</option>
            {governorates.map((row) => (
              <option key={row.id} value={row.id}>
                {row.name}
              </option>
            ))}
          </select>
          {governorates.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No governorates loaded yet (lookups come later / via sync).
            </p>
          ) : null}
        </label>

        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">Origin city</span>
          <select
            className={selectClassName}
            disabled={!governorateId}
            {...register('originalCityId')}
            value={cityId}
            onChange={(event) =>
              setValue('originalCityId', event.target.value, {
                shouldValidate: true,
              })
            }
          >
            <option value="">Not set</option>
            {cities.map((row) => (
              <option key={row.id} value={row.id}>
                {row.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="block space-y-1.5 text-sm">
        <span className="font-medium">Original address details</span>
        <textarea
          className={textareaClassName}
          {...register('originalAddressDetails')}
        />
      </label>

      <label className="block space-y-1.5 text-sm">
        <span className="font-medium">Notes</span>
        <textarea className={textareaClassName} {...register('notes')} />
      </label>

      {showHeadSelect && members.length > 0 ? (
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">Head of household</span>
          <select
            className={selectClassName}
            {...register('headPersonId')}
            value={headPersonId}
            onChange={(event) =>
              setValue('headPersonId', event.target.value, {
                shouldValidate: true,
              })
            }
          >
            <option value="">Not set</option>
            {members.map((person) => (
              <option key={person.id} value={person.id}>
                {personDisplayName(person)}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={isSaving}>
          {isSaving ? 'Saving…' : submitLabel}
        </Button>
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  )
}

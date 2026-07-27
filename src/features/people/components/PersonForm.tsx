import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { Button } from '@/components/ui/button'
import {
  fieldClassName,
  selectClassName,
  textareaClassName,
} from '@/components/forms/field-styles'
import {
  FAMILY_ROLE_OPTIONS,
  GENDER_OPTIONS,
  MARITAL_STATUS_OPTIONS,
} from '@/constants/demographics'
import {
  personFormSchema,
  type PersonFormValues,
} from '@/features/people/schemas/person.schema'
import type { Person } from '@/types/entities'

interface PersonFormProps {
  initial?: Person | null
  submitLabel?: string
  onSubmit: (values: PersonFormValues) => Promise<void>
  onCancel?: () => void
  isSaving?: boolean
  /** Offer checkbox to set as head when creating. */
  allowSetAsHead?: boolean
}

export function PersonForm({
  initial,
  submitLabel = 'Save person',
  onSubmit,
  onCancel,
  isSaving = false,
  allowSetAsHead = false,
}: PersonFormProps) {
  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<PersonFormValues>({
    resolver: zodResolver(personFormSchema),
    defaultValues: {
      familyRole: initial?.familyRole ?? 'HUSBAND',
      nationalId: initial?.nationalId ?? '',
      firstName: initial?.firstName ?? '',
      fatherName: initial?.fatherName ?? '',
      grandfatherName: initial?.grandfatherName ?? '',
      lastName: initial?.lastName ?? '',
      gender: initial?.gender ?? 'MALE',
      birthDate: initial?.birthDate ?? '',
      maritalStatus: initial?.maritalStatus ?? '',
      occupation: initial?.occupation ?? '',
      student: initial?.student ?? false,
      isPregnant: initial?.isPregnant ?? false,
      pregnancyMonth:
        initial?.pregnancyMonth != null ? String(initial.pregnancyMonth) : '',
      isBreastfeeding: initial?.isBreastfeeding ?? false,
      isDeceased: initial?.isDeceased ?? false,
      dateOfDeath: initial?.dateOfDeath ?? '',
      healthNotes: initial?.healthNotes ?? '',
      notes: initial?.notes ?? '',
      setAsHead: false,
    },
  })

  const gender = useWatch({ control, name: 'gender' })
  const isPregnant = useWatch({ control, name: 'isPregnant' })
  const isDeceased = useWatch({ control, name: 'isDeceased' })
  const isFemale = gender === 'FEMALE'

  return (
    <form
      onSubmit={handleSubmit(async (values) => {
        await onSubmit(values)
      })}
      className="space-y-4 text-left"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">Household role</span>
          <select className={selectClassName} {...register('familyRole')}>
            {FAMILY_ROLE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">Gender</span>
          <select
            className={selectClassName}
            {...register('gender', {
              onChange: (event) => {
                if (event.target.value !== 'FEMALE') {
                  setValue('isPregnant', false)
                  setValue('isBreastfeeding', false)
                  setValue('pregnancyMonth', '')
                }
              },
            })}
          >
            {GENDER_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">First name</span>
          <input className={fieldClassName} {...register('firstName')} />
          {errors.firstName ? (
            <p className="text-sm text-destructive">{errors.firstName.message}</p>
          ) : null}
        </label>
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">Father name</span>
          <input className={fieldClassName} {...register('fatherName')} />
          {errors.fatherName ? (
            <p className="text-sm text-destructive">{errors.fatherName.message}</p>
          ) : null}
        </label>
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">Grandfather name</span>
          <input className={fieldClassName} {...register('grandfatherName')} />
        </label>
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">Last name</span>
          <input className={fieldClassName} {...register('lastName')} />
          {errors.lastName ? (
            <p className="text-sm text-destructive">{errors.lastName.message}</p>
          ) : null}
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">National ID</span>
          <input className={fieldClassName} {...register('nationalId')} />
        </label>
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">Birth date</span>
          <input type="date" className={fieldClassName} {...register('birthDate')} />
        </label>
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">Marital status</span>
          <select className={selectClassName} {...register('maritalStatus')}>
            <option value="">Not set</option>
            {MARITAL_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">Occupation</span>
          <input className={fieldClassName} {...register('occupation')} />
        </label>
      </div>

      <div className="flex flex-wrap gap-4 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" className="size-4" {...register('student')} />
          Student
        </label>
        {isFemale ? (
          <>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                className="size-4"
                {...register('isPregnant')}
              />
              Pregnant
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                className="size-4"
                {...register('isBreastfeeding')}
              />
              Breastfeeding
            </label>
          </>
        ) : null}
        <label className="flex items-center gap-2">
          <input type="checkbox" className="size-4" {...register('isDeceased')} />
          Deceased
        </label>
      </div>
      {errors.isPregnant ? (
        <p className="text-sm text-destructive">{errors.isPregnant.message}</p>
      ) : null}
      {errors.isBreastfeeding ? (
        <p className="text-sm text-destructive">
          {errors.isBreastfeeding.message}
        </p>
      ) : null}

      {isPregnant && isFemale ? (
        <label className="block max-w-xs space-y-1.5 text-sm">
          <span className="font-medium">Pregnancy month (1–9)</span>
          <input
            type="number"
            min={1}
            max={9}
            className={fieldClassName}
            {...register('pregnancyMonth')}
          />
          {errors.pregnancyMonth ? (
            <p className="text-sm text-destructive">
              {errors.pregnancyMonth.message}
            </p>
          ) : null}
        </label>
      ) : null}

      {isDeceased ? (
        <label className="block max-w-xs space-y-1.5 text-sm">
          <span className="font-medium">Date of death</span>
          <input
            type="date"
            className={fieldClassName}
            {...register('dateOfDeath')}
          />
          {errors.dateOfDeath ? (
            <p className="text-sm text-destructive">
              {errors.dateOfDeath.message}
            </p>
          ) : null}
        </label>
      ) : null}

      <label className="block space-y-1.5 text-sm">
        <span className="font-medium">Health notes</span>
        <textarea className={textareaClassName} {...register('healthNotes')} />
      </label>

      <label className="block space-y-1.5 text-sm">
        <span className="font-medium">Notes</span>
        <textarea className={textareaClassName} {...register('notes')} />
      </label>

      {allowSetAsHead ? (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4" {...register('setAsHead')} />
          Set as head of household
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

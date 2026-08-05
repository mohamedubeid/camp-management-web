import { useEffect, useMemo, useRef, useState } from 'react'
import {
  useFieldArray,
  useForm,
  type FieldErrors,
  type Resolver,
} from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { FieldLabel } from '@/components/forms/FieldLabel'
import {
  selectClassName,
  textareaClassName,
} from '@/components/forms/field-styles'
import { FIELD_LIMITS } from '@/constants/field-limits'
import { HouseholdMemberFields } from '@/features/people/components/HouseholdMemberFields'
import { toHouseholdSaveInput } from '@/features/families/lib/household-mappers'
import {
  createEmptyHousehold,
  createEmptyMember,
  createHouseholdFormSchema,
  type HouseholdFormValues,
} from '@/features/families/schemas/household.schema'
import { ROUTES } from '@/constants/routes'
import { useCamps } from '@/hooks/useCamps'
import { useAllActivePeople } from '@/hooks/usePeople'
import { useSections } from '@/hooks/useSections'
import {
  focusAndScrollToField,
  getFirstErrorMessage,
  getFirstErrorPath,
} from '@/lib/forms/first-error'
import { translateMessage } from '@/lib/i18n'
import type { Family, Person } from '@/types/entities'

interface FamilyHouseholdFormProps {
  mode: 'create' | 'edit'
  initial?: HouseholdFormValues
  familyId?: string
  isSaving?: boolean
  error?: string | null
  onSubmit: (family: Family) => Promise<void> | void
  onCancel?: () => void
  saveHousehold: (
    input: ReturnType<typeof toHouseholdSaveInput>,
  ) => Promise<Family>
}

export function FamilyHouseholdForm({
  mode,
  initial,
  familyId,
  isSaving = false,
  error = null,
  onSubmit,
  onCancel,
  saveHousehold,
}: FamilyHouseholdFormProps) {
  const { t } = useTranslation()
  const { camps } = useCamps()
  const { sections } = useSections()
  const { people: allPeople } = useAllActivePeople()
  const [campOverride, setCampOverride] = useState<string | null>(null)
  const allPeopleRef = useRef<Person[]>(allPeople)

  useEffect(() => {
    allPeopleRef.current = allPeople
  }, [allPeople])

  const campFromSection = initial?.sectionId
    ? (sections.find((row) => row.id === initial.sectionId)?.campId ?? null)
    : null
  const campId = campOverride ?? campFromSection ?? camps[0]?.id ?? ''

  const householdResolver = useMemo(() => {
    const resolve: Resolver<HouseholdFormValues> = async (
      values,
      context,
      options,
    ) => {
      const existingByNationalId = new Map<string, string>()
      for (const person of allPeopleRef.current) {
        const nationalId = person.nationalId?.trim()
        if (nationalId) existingByNationalId.set(nationalId, person.id)
      }
      const resolveWithSchema = zodResolver(
        createHouseholdFormSchema(existingByNationalId),
      ) as Resolver<HouseholdFormValues>
      return resolveWithSchema(values, context, options)
    }
    return resolve
  }, [])

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<HouseholdFormValues>({
    resolver: householdResolver,
    defaultValues: initial ?? createEmptyHousehold(),
  })

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'members',
    keyName: '_fieldId',
  })

  const sectionsForCamp = sections.filter((section) => section.campId === campId)
  const campSelectDisabled = camps.length <= 1
  const submitDisabled = isSaving || sections.length === 0
  const submitLabel = isSaving
    ? t('common.saving')
    : mode === 'create'
      ? t('families.create')
      : t('families.save')
  const saveHint =
    mode === 'create'
      ? t('household.saveBarCreateHint')
      : t('household.saveBarEditHint')

  async function handleSave(values: HouseholdFormValues) {
    const family = await saveHousehold(toHouseholdSaveInput(values, familyId))
    await onSubmit(family)
  }

  function handleInvalid(formErrors: FieldErrors<HouseholdFormValues>) {
    const firstMessage = getFirstErrorMessage(formErrors)
    toast.error(
      firstMessage
        ? translateMessage(t, firstMessage)
        : t('common.toast.formInvalid'),
    )

    const firstPath = getFirstErrorPath(formErrors)
    if (firstPath) {
      // Wait a frame so error messages are painted before scrolling.
      requestAnimationFrame(() => {
        focusAndScrollToField(firstPath)
      })
    }
  }

  return (
    <form
      onSubmit={handleSubmit(
        (values) => void handleSave(values),
        handleInvalid,
      )}
      className="mx-auto flex w-full max-w-6xl items-start justify-center gap-6 text-start"
    >
      <div className="min-w-0 w-full max-w-3xl space-y-8">
        {sections.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t('families.needSetup')}{' '}
            <Link to={ROUTES.settingsTab('camps')} className="underline">
              {t('common.goToSettings')}
            </Link>
          </p>
        ) : null}

        {error ? (
          <p className="text-sm text-destructive">
            {translateMessage(t, error)}
          </p>
        ) : null}

        <div className="sticky top-0 z-20 -mx-1 border-b border-border/70 bg-background/90 px-1 py-3 shadow-[0_8px_24px_-16px_rgba(0,0,0,0.25)] backdrop-blur-md supports-backdrop-filter:bg-background/75 lg:hidden">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">{saveHint}</p>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
              {onCancel ? (
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="w-full sm:w-auto"
                  onClick={onCancel}
                >
                  {t('common.cancel')}
                </Button>
              ) : null}
              <Button
                type="submit"
                size="lg"
                className="w-full min-w-0 shadow-sm sm:min-w-40 sm:w-auto"
                disabled={submitDisabled}
              >
                {submitLabel}
              </Button>
            </div>
          </div>
        </div>

        <section className="space-y-4 overflow-hidden rounded-xl border border-border bg-card p-0 shadow-xs">
          <div className="border-b border-border bg-muted/40 px-4 py-3">
            <h2 className="text-sm font-semibold tracking-tight">
              {t('household.placementTitle')}
            </h2>
          </div>
          <div className="grid gap-4 px-4 pb-4 sm:grid-cols-2">
            <label className="block space-y-1.5 text-sm">
              <span className="font-medium">{t('families.fields.camp')}</span>
              <select
                className={selectClassName}
                value={campId}
                disabled={campSelectDisabled || mode === 'edit'}
                onChange={(event) => {
                  setCampOverride(event.target.value)
                  setValue('sectionId', '', { shouldValidate: true })
                }}
              >
                <option value="">{t('families.selectCamp')}</option>
                {camps.map((camp) => (
                  <option key={camp.id} value={camp.id}>
                    {camp.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1.5 text-sm">
              <FieldLabel required>{t('families.fields.section')}</FieldLabel>
              <select className={selectClassName} {...register('sectionId')}>
                <option value="">{t('families.selectSection')}</option>
                {sectionsForCamp.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.name}
                    {section.code ? ` (${section.code})` : ''}
                  </option>
                ))}
              </select>
              {errors.sectionId ? (
                <p className="text-sm text-destructive">
                  {translateMessage(t, errors.sectionId.message)}
                </p>
              ) : null}
            </label>
          </div>
        </section>

        {fields.map((field, index) => (
          <HouseholdMemberFields
            key={field._fieldId}
            control={control as never}
            register={register as never}
            setValue={setValue as never}
            errors={errors as never}
            namePrefix={`members.${index}`}
            memberNumber={index + 1}
            isHead={index === 0}
            showFamilyContactFields={index === 0}
            title={
              index === 0
                ? t('household.headPersonalTitle')
                : t('household.memberTitle', { number: index + 1 })
            }
            onRemove={
              index === 0
                ? undefined
                : () => {
                    remove(index)
                  }
            }
          />
        ))}

        <div className="rounded-xl border border-dashed border-emerald-500/30 bg-emerald-500/[0.04] p-3">
          <Button
            type="button"
            variant="outline"
            className="border-emerald-500/30 bg-background/80 text-emerald-800 hover:bg-emerald-500/10 hover:text-emerald-900 dark:text-emerald-200 dark:hover:text-emerald-100"
            onClick={() =>
              append(createEmptyMember({ familyRole: 'CHILD' }))
            }
          >
            <Plus data-icon="inline-start" />
            {t('household.addMember')}
          </Button>
        </div>

        <section className="space-y-2 rounded-xl border border-border p-4">
          <label className="block space-y-1.5 text-sm">
            <span className="font-medium">{t('household.familyNotes')}</span>
          <textarea
            className={textareaClassName}
            maxLength={FIELD_LIMITS.notes}
            placeholder={t('household.placeholders.familyNotes')}
            {...register('notes')}
          />
          {errors.notes ? (
            <p className="text-sm text-destructive">
              {translateMessage(t, errors.notes.message)}
            </p>
          ) : null}
          </label>
        </section>
      </div>

      <aside className="sticky top-4 hidden w-48 shrink-0 lg:block">
        <div className="space-y-3 rounded-xl border border-border/70 bg-background/90 p-3 shadow-sm backdrop-blur-md supports-backdrop-filter:bg-background/75">
          <p className="text-xs leading-snug text-muted-foreground">{saveHint}</p>
          <Button
            type="submit"
            size="lg"
            className="w-full shadow-sm"
            disabled={submitDisabled}
          >
            {submitLabel}
          </Button>
          {onCancel ? (
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="w-full"
              onClick={onCancel}
            >
              {t('common.cancel')}
            </Button>
          ) : null}
        </div>
      </aside>
    </form>
  )
}

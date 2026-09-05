import { useEffect, useMemo } from 'react'
import {
  type Control,
  type FieldErrors,
  type FieldValues,
  type UseFormRegister,
  type UseFormSetValue,
  useWatch,
} from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { IdMultiSelect } from '@/components/forms/IdMultiSelect'
import { FieldLabel, RequiredFieldsNote } from '@/components/forms/FieldLabel'
import { DateInput } from '@/components/forms/DateInput'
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
import { FIELD_LIMITS } from '@/constants/field-limits'
import {
  canHavePregnancy,
  defaultGenderForRole,
  defaultMaritalForRole,
  formatAgeFromBirthDate,
  type MemberFormValues,
} from '@/features/families/schemas/household.schema'
import {
  useCities,
  useDisabilityTypes,
  useDiseases,
  useGovernorates,
  useNeeds,
  useSpecialConditions,
} from '@/hooks/useLookups'
import { translateMessage } from '@/lib/i18n'
import { cn, toDateInputValue, todayDateInputValue } from '@/lib/utils'
import type { FamilyRole, Gender } from '@/types/entities'

function fieldPath(prefix: string, name: string) {
  return prefix ? `${prefix}.${name}` : name
}

interface HouseholdMemberFieldsProps {
  control: Control<FieldValues>
  register: UseFormRegister<FieldValues>
  setValue: UseFormSetValue<FieldValues>
  errors?: FieldErrors<FieldValues>
  namePrefix?: string
  isHead?: boolean
  showFamilyContactFields?: boolean
  /** 1-based member number for visual identity */
  memberNumber?: number
  title?: string
  onRemove?: () => void
}

export function HouseholdMemberFields({
  control,
  register,
  setValue,
  errors,
  namePrefix = '',
  isHead = false,
  showFamilyContactFields = false,
  memberNumber = 1,
  title,
  onRemove,
}: HouseholdMemberFieldsProps) {
  const { t } = useTranslation()
  const p = (name: string) => fieldPath(namePrefix, name)

  const familyRole = useWatch({ control, name: p('familyRole') }) as FamilyRole
  const gender = useWatch({ control, name: p('gender') }) as Gender
  const isPregnant = useWatch({ control, name: p('isPregnant') }) as boolean
  const maritalStatus = useWatch({
    control,
    name: p('maritalStatus'),
  }) as string
  const firstName = useWatch({ control, name: p('firstName') }) as string
  const fatherName = useWatch({ control, name: p('fatherName') }) as string
  const lastName = useWatch({ control, name: p('lastName') }) as string
  const birthDate = useWatch({ control, name: p('birthDate') }) as string
  const dateOfDeath = useWatch({ control, name: p('dateOfDeath') }) as string
  const student = useWatch({ control, name: p('student') }) as boolean
  const governorateId = useWatch({
    control,
    name: p('originalGovernorateId'),
  }) as string
  const cityId = useWatch({
    control,
    name: p('originalCityId'),
  }) as string
  const isDeceased = useWatch({ control, name: p('isDeceased') }) as boolean
  const hasDiseases = useWatch({
    control,
    name: p('health.hasDiseases'),
  }) as boolean
  const diseaseIds =
    (useWatch({ control, name: p('health.diseaseIds') }) as string[]) ?? []
  const hasDisabilities = useWatch({
    control,
    name: p('health.hasDisabilities'),
  }) as boolean
  const disabilityIds =
    (useWatch({ control, name: p('health.disabilityIds') }) as string[]) ?? []
  const needIds =
    (useWatch({ control, name: p('health.needIds') }) as string[]) ?? []
  const hasSpecialConditions = useWatch({
    control,
    name: p('health.hasSpecialConditions'),
  }) as boolean
  const specialConditionIds =
    (useWatch({
      control,
      name: p('health.specialConditionIds'),
    }) as string[]) ?? []

  const { governorates } = useGovernorates()
  const { cities } = useCities(governorateId || undefined)
  const { diseases } = useDiseases()
  const { disabilityTypes } = useDisabilityTypes()
  const { needs } = useNeeds()
  const { specialConditions } = useSpecialConditions()

  const selectedDisabilityIds = useMemo(
    () => new Set(hasDisabilities ? disabilityIds : []),
    [disabilityIds, hasDisabilities],
  )
  const needsByDisability = useMemo(() => {
    return disabilityTypes
      .filter((type) => selectedDisabilityIds.has(type.id))
      .map((type) => ({
        type,
        options: needs.filter((need) => need.disabilityTypeId === type.id),
      }))
      .filter((group) => group.options.length > 0)
  }, [disabilityTypes, needs, selectedDisabilityIds])
  const allowedNeedIds = useMemo(
    () =>
      new Set(
        needsByDisability.flatMap((group) =>
          group.options.map((need) => need.id),
        ),
      ),
    [needsByDisability],
  )

  useEffect(() => {
    const pruned = needIds.filter((id) => allowedNeedIds.has(id))
    if (pruned.length !== needIds.length) {
      setValue(p('health.needIds'), pruned, { shouldValidate: true })
    }
  }, [allowedNeedIds, needIds, p, setValue])

  const showPregnancy = canHavePregnancy(familyRole, gender)
  const ageLabel = formatAgeFromBirthDate(birthDate, t)
  const liveName = [firstName, fatherName, lastName]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' ')
  const stripeTone = memberNumber % 2 === 0 ? 'even' : 'odd'
  const maritalOptions = MARITAL_STATUS_OPTIONS.filter((option) => {
    if (option.value === 'POLYGAMOUS') {
      return familyRole === 'HUSBAND'
    }
    if (familyRole === 'HUSBAND' || familyRole === 'WIFE') {
      return option.value !== 'SINGLE'
    }
    return true
  })

  const memberErrors = (
    namePrefix
      ? namePrefix.split('.').reduce<unknown>((acc, key) => {
          if (acc && typeof acc === 'object' && key in acc) {
            return (acc as Record<string, unknown>)[key]
          }
          return undefined
        }, errors)
      : errors
  ) as FieldErrors<MemberFormValues> | undefined

  function clearPregnancyFields() {
    setValue(p('isPregnant'), false)
    setValue(p('isBreastfeeding'), false)
    setValue(p('pregnancyMonth'), '')
  }

  function applyRoleDefaults(role: FamilyRole) {
    const nextGender = defaultGenderForRole(role)
    if (nextGender) {
      setValue(p('gender'), nextGender, { shouldValidate: true })
    }
    setValue(p('maritalStatus'), defaultMaritalForRole(role), {
      shouldValidate: true,
    })
    const effectiveGender = nextGender ?? gender
    if (!canHavePregnancy(role, effectiveGender)) {
      clearPregnancyFields()
    }
  }

  return (
    <section
      id={`household-member-${memberNumber}`}
      className={cn(
        'scroll-mt-4 space-y-5 overflow-hidden rounded-xl border text-start shadow-sm',
        isHead
          ? 'border-primary/35 bg-primary/3'
          : stripeTone === 'even'
            ? 'border-border bg-muted/35'
            : 'border-border bg-background',
      )}
    >
      <div
        className={cn(
          'sticky top-0 z-10 flex flex-wrap items-start justify-between gap-3 border-b px-4 py-3 backdrop-blur-sm',
          isHead
            ? 'border-primary/20 bg-primary/10'
            : stripeTone === 'even'
              ? 'border-border bg-muted/80'
              : 'border-border bg-background/95',
        )}
      >
        <div className="flex min-w-0 items-start gap-3">
          <span
            className={cn(
              'flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold tabular-nums',
              isHead
                ? 'bg-primary text-primary-foreground'
                : 'bg-foreground/90 text-background',
            )}
            aria-hidden
          >
            {memberNumber}
          </span>
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold tracking-tight">
                {title ??
                  (isHead
                    ? t('household.headPersonalTitle')
                    : t('household.memberTitle', { number: memberNumber }))}
              </h3>
              {isHead ? (
                <span className="inline-flex rounded-md bg-primary/15 px-2 py-0.5 text-xs font-medium text-primary">
                  {t('people.headBadge')}
                </span>
              ) : null}
            </div>
            <p className="truncate text-sm text-muted-foreground">
              {liveName || t('household.memberNamePending')}
            </p>
          </div>
        </div>
        {onRemove ? (
          <Button type="button" variant="destructive" size="sm" onClick={onRemove}>
            {t('common.remove')}
          </Button>
        ) : null}
      </div>

      <div className="space-y-5 px-4 pb-4">
      <RequiredFieldsNote />

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5 text-sm">
          <FieldLabel required>{t('people.fields.familyRole')}</FieldLabel>
          <select
            className={selectClassName}
            {...register(p('familyRole'), {
              onChange: (event) => {
                applyRoleDefaults(event.target.value as FamilyRole)
              },
            })}
          >
            {FAMILY_ROLE_OPTIONS.filter(
              (option) =>
                (option.value !== 'SINGLE_WOMAN' &&
                  option.value !== 'SINGLE_FAMILY_PROVIDER') ||
                isHead ||
                familyRole === option.value,
            ).map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.labelKey)}
              </option>
            ))}
          </select>
          {memberErrors?.familyRole ? (
            <p className="text-sm text-destructive">
              {translateMessage(t, memberErrors.familyRole.message)}
            </p>
          ) : null}
        </label>

        <label className="block space-y-1.5 text-sm">
          <FieldLabel required>{t('people.fields.gender')}</FieldLabel>
          <select
            className={selectClassName}
            {...register(p('gender'), {
              onChange: (event) => {
                if (
                  !canHavePregnancy(
                    familyRole,
                    event.target.value as Gender,
                  )
                ) {
                  clearPregnancyFields()
                }
              },
            })}
          >
            {GENDER_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.labelKey)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5 text-sm">
          <FieldLabel required>{t('people.fields.firstName')}</FieldLabel>
          <input
            className={fieldClassName}
            maxLength={FIELD_LIMITS.name}
            placeholder={t('household.placeholders.firstName')}
            {...register(p('firstName'))}
          />
          {memberErrors?.firstName ? (
            <p className="text-sm text-destructive">
              {translateMessage(t, memberErrors.firstName.message)}
            </p>
          ) : null}
        </label>
        <label className="block space-y-1.5 text-sm">
          <FieldLabel required>{t('people.fields.fatherName')}</FieldLabel>
          <input
            className={fieldClassName}
            maxLength={FIELD_LIMITS.name}
            placeholder={t('household.placeholders.fatherName')}
            {...register(p('fatherName'))}
          />
          {memberErrors?.fatherName ? (
            <p className="text-sm text-destructive">
              {translateMessage(t, memberErrors.fatherName.message)}
            </p>
          ) : null}
        </label>
        <label className="block space-y-1.5 text-sm">
          <FieldLabel>{t('people.fields.grandfatherName')}</FieldLabel>
          <input
            className={fieldClassName}
            maxLength={FIELD_LIMITS.name}
            placeholder={t('household.placeholders.grandfatherName')}
            {...register(p('grandfatherName'))}
          />
          {memberErrors?.grandfatherName ? (
            <p className="text-sm text-destructive">
              {translateMessage(t, memberErrors.grandfatherName.message)}
            </p>
          ) : null}
        </label>
        <label className="block space-y-1.5 text-sm">
          <FieldLabel required>{t('people.fields.lastName')}</FieldLabel>
          <input
            className={fieldClassName}
            maxLength={FIELD_LIMITS.name}
            placeholder={t('household.placeholders.lastName')}
            {...register(p('lastName'))}
          />
          {memberErrors?.lastName ? (
            <p className="text-sm text-destructive">
              {translateMessage(t, memberErrors.lastName.message)}
            </p>
          ) : null}
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5 text-sm">
          <FieldLabel required={isHead || familyRole === 'WIFE'}>
            {isHead
              ? t('household.fields.headNationalId')
              : t('people.fields.nationalId')}
          </FieldLabel>
          <input
            className={fieldClassName}
            inputMode="numeric"
            maxLength={FIELD_LIMITS.nationalId}
            placeholder={t('household.placeholders.nationalId')}
            {...register(p('nationalId'))}
          />
          {memberErrors?.nationalId ? (
            <p className="text-sm text-destructive">
              {translateMessage(t, memberErrors.nationalId.message)}
            </p>
          ) : null}
        </label>
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">{t('people.fields.maritalStatus')}</span>
          <select
            className={selectClassName}
            {...register(p('maritalStatus'))}
            value={maritalStatus || defaultMaritalForRole(familyRole)}
            onChange={(event) => {
              setValue(p('maritalStatus'), event.target.value, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }}
          >
            {maritalOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.labelKey)}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1.5 text-sm">
          <FieldLabel required>{t('people.fields.birthDate')}</FieldLabel>
          <DateInput
            max={todayDateInputValue(-1)}
            {...register(p('birthDate'))}
            value={toDateInputValue(birthDate)}
            onChange={(event) => {
              setValue(p('birthDate'), event.target.value, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }}
          />
          {memberErrors?.birthDate ? (
            <p className="text-sm text-destructive">
              {translateMessage(t, memberErrors.birthDate.message)}
            </p>
          ) : null}
        </label>
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">{t('household.age')}</span>
          <input
            className={fieldClassName}
            value={ageLabel ?? ''}
            readOnly
            placeholder={t('household.ageFromBirthDate')}
          />
        </label>
      </div>

      {showFamilyContactFields ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5 text-sm">
              <FieldLabel required>{t('families.fields.phone')}</FieldLabel>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={FIELD_LIMITS.phone}
                className={fieldClassName}
                placeholder={t('household.placeholders.phone')}
                {...register(p('phone'))}
              />
              {memberErrors?.phone ? (
                <p className="text-sm text-destructive">
                  {translateMessage(t, memberErrors.phone.message)}
                </p>
              ) : null}
            </label>
            <label className="block space-y-1.5 text-sm">
              <span className="font-medium">
                {t('families.fields.alternatePhone')}
              </span>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={FIELD_LIMITS.phone}
                className={fieldClassName}
                placeholder={t('household.placeholders.alternatePhone')}
                {...register(p('alternatePhone'))}
              />
              {memberErrors?.alternatePhone ? (
                <p className="text-sm text-destructive">
                  {translateMessage(t, memberErrors.alternatePhone.message)}
                </p>
              ) : null}
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5 text-sm">
              <span className="font-medium">
                {t('families.fields.originGovernorate')}
              </span>
              <select
                className={selectClassName}
                {...register(p('originalGovernorateId'))}
                value={governorateId || ''}
                onChange={(event) => {
                  setValue(p('originalGovernorateId'), event.target.value, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                  setValue(p('originalCityId'), '', { shouldDirty: true })
                }}
              >
                <option value="">{t('common.notSet')}</option>
                {governorates.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1.5 text-sm">
              <span className="font-medium">
                {t('families.fields.originCity')}
              </span>
              <select
                className={selectClassName}
                disabled={!governorateId}
                {...register(p('originalCityId'))}
                value={cityId || ''}
                onChange={(event) => {
                  setValue(p('originalCityId'), event.target.value, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }}
              >
                <option value="">{t('common.notSet')}</option>
                {cities.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block space-y-1.5 text-sm">
            <span className="font-medium">
              {t('families.fields.addressDetails')}
            </span>
            <textarea
              className={textareaClassName}
              maxLength={FIELD_LIMITS.notes}
              placeholder={t('household.placeholders.addressDetails')}
              {...register(p('originalAddressDetails'))}
            />
            {memberErrors?.originalAddressDetails ? (
              <p className="text-sm text-destructive">
                {translateMessage(
                  t,
                  memberErrors.originalAddressDetails.message,
                )}
              </p>
            ) : null}
          </label>
        </>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">{t('people.fields.occupation')}</span>
          <input
            className={fieldClassName}
            maxLength={FIELD_LIMITS.occupation}
            placeholder={t('household.placeholders.occupation')}
            disabled={student}
            {...register(p('occupation'), {
              onChange: (event) => {
                if (String(event.target.value).trim()) {
                  setValue(p('student'), false, { shouldValidate: true })
                }
              },
            })}
          />
          {memberErrors?.occupation ? (
            <p className="text-sm text-destructive">
              {translateMessage(t, memberErrors.occupation.message)}
            </p>
          ) : null}
        </label>
        <label className="flex items-center gap-2 pb-2 text-sm">
          <input
            type="checkbox"
            className="size-4"
            {...register(p('student'), {
              onChange: (event) => {
                if (event.target.checked) {
                  setValue(p('occupation'), '', { shouldValidate: true })
                }
              },
            })}
          />
          {t('people.fields.student')}
        </label>
      </div>

      <div className="space-y-3 rounded-lg border border-border p-3">
        <div>
          <h4 className="text-sm font-medium">
            {isHead
              ? t('household.headHealthTitle')
              : t('household.memberHealthTitle')}
          </h4>
          <p className="text-sm text-muted-foreground">
            {t('household.healthHint')}
          </p>
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4"
            {...register(p('health.hasDiseases'), {
              onChange: (event) => {
                if (!event.target.checked) {
                  setValue(p('health.diseaseIds'), [])
                }
              },
            })}
          />
          {t('people.healthPanel.diseases')}
        </label>
        {hasDiseases ? (
          <div className="space-y-1">
            <IdMultiSelect
              options={diseases}
              value={diseaseIds}
              onChange={(next) =>
                setValue(p('health.diseaseIds'), next, { shouldValidate: true })
              }
              emptyLabel={t('people.healthPanel.noLookups')}
              columns={2}
            />
          </div>
        ) : null}

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4"
            {...register(p('health.hasDisabilities'), {
              onChange: (event) => {
                if (!event.target.checked) {
                  setValue(p('health.disabilityIds'), [])
                  setValue(p('health.needIds'), [])
                }
              },
            })}
          />
          {t('people.healthPanel.disabilities')}
        </label>
        {hasDisabilities ? (
          <div className="space-y-1">
            <IdMultiSelect
              options={disabilityTypes}
              value={disabilityIds}
              onChange={(next) =>
                setValue(p('health.disabilityIds'), next, {
                  shouldValidate: true,
                })
              }
              emptyLabel={t('people.healthPanel.noLookups')}
              columns={2}
            />
          </div>
        ) : null}

        {hasDisabilities && disabilityIds.length > 0 ? (
          <div className="space-y-2">
            <p className="text-sm font-medium">
              {t('people.healthPanel.needs')}
            </p>
            {needsByDisability.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {t('people.healthPanel.emptyNeedsForDisabilities')}
              </p>
            ) : (
              needsByDisability.map((group) => (
                <div key={group.type.id} className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">
                    {group.type.name}
                  </p>
                  <IdMultiSelect
                    options={group.options}
                    value={needIds}
                    onChange={(next) => {
                      const groupIds = new Set(
                        group.options.map((option) => option.id),
                      )
                      const kept = needIds.filter((id) => !groupIds.has(id))
                      setValue(p('health.needIds'), [...kept, ...next], {
                        shouldValidate: true,
                      })
                    }}
                    emptyLabel={t('people.healthPanel.noLookups')}
                    columns={2}
                  />
                </div>
              ))
            )}
          </div>
        ) : null}

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4"
            {...register(p('health.hasSpecialConditions'), {
              onChange: (event) => {
                if (!event.target.checked) {
                  setValue(p('health.specialConditionIds'), [])
                  setValue(p('health.specialConditionNotes'), '')
                }
              },
            })}
          />
          {t('people.healthPanel.conditions')}
        </label>
        {hasSpecialConditions ? (
          <div className="space-y-2">
            <IdMultiSelect
              options={specialConditions}
              value={specialConditionIds}
              onChange={(next) =>
                setValue(p('health.specialConditionIds'), next, {
                  shouldValidate: true,
                })
              }
              emptyLabel={t('people.healthPanel.noLookups')}
            />
            <input
              className={fieldClassName}
              maxLength={FIELD_LIMITS.notes}
              placeholder={t('people.healthPanel.optionalNotes')}
              {...register(p('health.specialConditionNotes'))}
            />
            {memberErrors?.health &&
            'specialConditionNotes' in memberErrors.health &&
            memberErrors.health.specialConditionNotes ? (
              <p className="text-sm text-destructive">
                {translateMessage(
                  t,
                  (
                    memberErrors.health.specialConditionNotes as {
                      message?: string
                    }
                  ).message,
                )}
              </p>
            ) : null}
          </div>
        ) : null}

        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">{t('people.fields.healthNotes')}</span>
          <textarea
            className={textareaClassName}
            maxLength={FIELD_LIMITS.notes}
            placeholder={t('household.placeholders.healthNotes')}
            {...register(p('healthNotes'))}
          />
          {memberErrors?.healthNotes ? (
            <p className="text-sm text-destructive">
              {translateMessage(t, memberErrors.healthNotes.message)}
            </p>
          ) : null}
        </label>
      </div>

      {(showPregnancy || !isHead) ? (
        <div className="flex flex-wrap gap-4 text-sm">
          {showPregnancy ? (
            <>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  className="size-4"
                  {...register(p('isPregnant'))}
                />
                {t('people.fields.pregnant')}
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  className="size-4"
                  {...register(p('isBreastfeeding'))}
                />
                {t('people.fields.breastfeeding')}
              </label>
            </>
          ) : null}
          {!isHead ? (
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                className="size-4"
                {...register(p('isDeceased'))}
              />
              {t('people.fields.deceased')}
            </label>
          ) : null}
        </div>
      ) : null}

      {isPregnant && showPregnancy ? (
        <label className="block max-w-xs space-y-1.5 text-sm">
          <FieldLabel required>{t('people.fields.pregnancyMonth')}</FieldLabel>
          <input
            type="number"
            min={1}
            max={9}
            maxLength={FIELD_LIMITS.pregnancyMonth}
            className={fieldClassName}
            placeholder={t('household.placeholders.pregnancyMonth')}
            {...register(p('pregnancyMonth'))}
          />
          <p className="text-xs text-muted-foreground">
            {t('validation.requiredWhenPregnant')}
          </p>
          {memberErrors?.pregnancyMonth ? (
            <p className="text-sm text-destructive">
              {translateMessage(t, memberErrors.pregnancyMonth.message)}
            </p>
          ) : null}
        </label>
      ) : null}

      {!isHead && isDeceased ? (
        <label className="block max-w-xs space-y-1.5 text-sm">
          <FieldLabel required>{t('people.fields.dateOfDeath')}</FieldLabel>
          <DateInput
            {...register(p('dateOfDeath'))}
            value={toDateInputValue(dateOfDeath)}
            onChange={(event) => {
              setValue(p('dateOfDeath'), event.target.value, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }}
          />
          <p className="text-xs text-muted-foreground">
            {t('validation.requiredWhenDeceased')}
          </p>
          {memberErrors?.dateOfDeath ? (
            <p className="text-sm text-destructive">
              {translateMessage(t, memberErrors.dateOfDeath.message)}
            </p>
          ) : null}
        </label>
      ) : null}

      <label className="block space-y-1.5 text-sm">
        <span className="font-medium">{t('people.fields.notes')}</span>
        <textarea
          className={textareaClassName}
          maxLength={FIELD_LIMITS.notes}
          placeholder={t('household.placeholders.memberNotes')}
          {...register(p('notes'))}
        />
        {memberErrors?.notes ? (
          <p className="text-sm text-destructive">
            {translateMessage(t, memberErrors.notes.message)}
          </p>
        ) : null}
      </label>
      </div>
    </section>
  )
}

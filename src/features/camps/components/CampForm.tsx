import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'

import { Button } from '@/components/ui/button'
import {
  fieldClassName,
  textareaClassName,
} from '@/components/forms/field-styles'
import {
  campFormSchema,
  formatCoordinate,
  type CampFormValues,
} from '@/features/camps/schemas/camp.schema'
import { translateMessage } from '@/lib/i18n'
import type { Camp } from '@/types/entities'

interface CampFormProps {
  initial?: Camp | null
  submitLabel?: string
  onSubmit: (values: CampFormValues) => Promise<void>
  onCancel?: () => void
  isSaving?: boolean
}

export function CampForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
  isSaving = false,
}: CampFormProps) {
  const { t } = useTranslation()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CampFormValues>({
    resolver: zodResolver(campFormSchema),
    defaultValues: {
      name: initial?.name ?? '',
      description: initial?.description ?? '',
      managerName: initial?.managerName ?? '',
      phone: initial?.phone ?? '',
      alternatePhone: initial?.alternatePhone ?? '',
      latitude: formatCoordinate(initial?.latitude),
      longitude: formatCoordinate(initial?.longitude),
      addressDetails: initial?.addressDetails ?? '',
      isActive: initial?.isActive ?? true,
    },
  })

  return (
    <form
      onSubmit={handleSubmit(async (values) => {
        await onSubmit(values)
      })}
      className="space-y-4 text-start"
    >
      <label className="block space-y-1.5 text-sm">
        <span className="font-medium">{t('settings.camps.fields.name')}</span>
        <input
          type="text"
          autoComplete="off"
          className={fieldClassName}
          {...register('name')}
        />
        {errors.name ? (
          <p className="text-sm text-destructive">
            {translateMessage(t, errors.name.message)}
          </p>
        ) : null}
      </label>

      <label className="block space-y-1.5 text-sm">
        <span className="font-medium">
          {t('settings.camps.fields.description')}
        </span>
        <textarea className={textareaClassName} {...register('description')} />
        {errors.description ? (
          <p className="text-sm text-destructive">
            {translateMessage(t, errors.description.message)}
          </p>
        ) : null}
      </label>

      <fieldset className="space-y-3 rounded-lg border border-border/70 p-3">
        <legend className="px-1 text-sm font-medium text-foreground">
          {t('settings.camps.shelterSection')}
        </legend>

        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">
            {t('settings.camps.fields.managerName')}
          </span>
          <input
            type="text"
            autoComplete="off"
            className={fieldClassName}
            {...register('managerName')}
          />
          {errors.managerName ? (
            <p className="text-sm text-destructive">
              {translateMessage(t, errors.managerName.message)}
            </p>
          ) : null}
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1.5 text-sm">
            <span className="font-medium">
              {t('settings.camps.fields.phone')}
            </span>
            <input
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              dir="ltr"
              className={fieldClassName}
              placeholder="0591234567"
              {...register('phone')}
            />
            {errors.phone ? (
              <p className="text-sm text-destructive">
                {translateMessage(t, errors.phone.message)}
              </p>
            ) : null}
          </label>

          <label className="block space-y-1.5 text-sm">
            <span className="font-medium">
              {t('settings.camps.fields.alternatePhone')}
            </span>
            <input
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              dir="ltr"
              className={fieldClassName}
              placeholder="0561234567"
              {...register('alternatePhone')}
            />
            {errors.alternatePhone ? (
              <p className="text-sm text-destructive">
                {translateMessage(t, errors.alternatePhone.message)}
              </p>
            ) : null}
          </label>
        </div>

        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">
            {t('settings.camps.fields.addressDetails')}
          </span>
          <textarea
            className={textareaClassName}
            {...register('addressDetails')}
          />
          {errors.addressDetails ? (
            <p className="text-sm text-destructive">
              {translateMessage(t, errors.addressDetails.message)}
            </p>
          ) : null}
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1.5 text-sm">
            <span className="font-medium">
              {t('settings.camps.fields.latitude')}
            </span>
            <input
              type="text"
              inputMode="decimal"
              dir="ltr"
              className={fieldClassName}
              placeholder="31.5017000"
              {...register('latitude')}
            />
            {errors.latitude ? (
              <p className="text-sm text-destructive">
                {translateMessage(t, errors.latitude.message)}
              </p>
            ) : null}
          </label>

          <label className="block space-y-1.5 text-sm">
            <span className="font-medium">
              {t('settings.camps.fields.longitude')}
            </span>
            <input
              type="text"
              inputMode="decimal"
              dir="ltr"
              className={fieldClassName}
              placeholder="34.4668000"
              {...register('longitude')}
            />
            {errors.longitude ? (
              <p className="text-sm text-destructive">
                {translateMessage(t, errors.longitude.message)}
              </p>
            ) : null}
          </label>
        </div>
        <p className="text-xs text-muted-foreground">
          {t('settings.camps.gpsHint')}
        </p>
      </fieldset>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="size-4 rounded border"
          {...register('isActive')}
        />
        <span>{t('settings.camps.fields.active')}</span>
      </label>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={isSaving}>
          {isSaving
            ? t('common.saving')
            : (submitLabel ?? t('settings.camps.save'))}
        </Button>
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel}>
            {t('common.cancel')}
          </Button>
        ) : null}
      </div>
    </form>
  )
}

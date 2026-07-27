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

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4 rounded border" {...register('isActive')} />
        <span>{t('settings.camps.fields.active')}</span>
      </label>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={isSaving}>
          {isSaving ? t('common.saving') : (submitLabel ?? t('settings.camps.save'))}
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

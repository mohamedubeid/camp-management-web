import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'

import { Button } from '@/components/ui/button'
import {
  fieldClassName,
  textareaClassName,
} from '@/components/forms/field-styles'
import {
  sectionFormSchema,
  type SectionFormValues,
} from '@/features/sections/schemas/section.schema'
import { translateMessage } from '@/lib/i18n'
import type { Section } from '@/types/entities'

interface SectionFormProps {
  initial?: Section | null
  submitLabel?: string
  onSubmit: (values: SectionFormValues) => Promise<void>
  onCancel?: () => void
  isSaving?: boolean
}

export function SectionForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
  isSaving = false,
}: SectionFormProps) {
  const { t } = useTranslation()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SectionFormValues>({
    resolver: zodResolver(sectionFormSchema),
    defaultValues: {
      name: initial?.name ?? '',
      code: initial?.code ?? '',
      notes: initial?.notes ?? '',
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
        <span className="font-medium">
          {t('settings.sections.fields.name')}
        </span>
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
          {t('settings.sections.fields.code')}
        </span>
        <input
          type="text"
          autoComplete="off"
          className={fieldClassName}
          {...register('code')}
        />
        {errors.code ? (
          <p className="text-sm text-destructive">
            {translateMessage(t, errors.code.message)}
          </p>
        ) : null}
      </label>

      <label className="block space-y-1.5 text-sm">
        <span className="font-medium">
          {t('settings.sections.fields.notes')}
        </span>
        <textarea className={textareaClassName} {...register('notes')} />
        {errors.notes ? (
          <p className="text-sm text-destructive">
            {translateMessage(t, errors.notes.message)}
          </p>
        ) : null}
      </label>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={isSaving}>
          {isSaving
            ? t('common.saving')
            : (submitLabel ?? t('settings.sections.save'))}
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

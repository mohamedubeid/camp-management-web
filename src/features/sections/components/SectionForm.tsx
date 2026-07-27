import { useForm } from 'react-hook-form'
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
  submitLabel = 'Save section',
  onSubmit,
  onCancel,
  isSaving = false,
}: SectionFormProps) {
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
      className="space-y-4 text-left"
    >
      <label className="block space-y-1.5 text-sm">
        <span className="font-medium">Name</span>
        <input
          type="text"
          autoComplete="off"
          className={fieldClassName}
          {...register('name')}
        />
        {errors.name ? (
          <p className="text-sm text-destructive">{errors.name.message}</p>
        ) : null}
      </label>

      <label className="block space-y-1.5 text-sm">
        <span className="font-medium">Code</span>
        <input
          type="text"
          autoComplete="off"
          className={fieldClassName}
          {...register('code')}
        />
        {errors.code ? (
          <p className="text-sm text-destructive">{errors.code.message}</p>
        ) : null}
      </label>

      <label className="block space-y-1.5 text-sm">
        <span className="font-medium">Notes</span>
        <textarea className={textareaClassName} {...register('notes')} />
        {errors.notes ? (
          <p className="text-sm text-destructive">{errors.notes.message}</p>
        ) : null}
      </label>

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

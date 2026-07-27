import { useForm } from 'react-hook-form'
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
  submitLabel = 'Save camp',
  onSubmit,
  onCancel,
  isSaving = false,
}: CampFormProps) {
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
        <span className="font-medium">Description</span>
        <textarea className={textareaClassName} {...register('description')} />
        {errors.description ? (
          <p className="text-sm text-destructive">
            {errors.description.message}
          </p>
        ) : null}
      </label>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4 rounded border" {...register('isActive')} />
        <span>Active camp</span>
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

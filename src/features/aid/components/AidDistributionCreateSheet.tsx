import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { useUiStore } from '@/app/store/ui-store'
import { Button } from '@/components/ui/button'
import { DateInput } from '@/components/forms/DateInput'
import {
  fieldClassName,
  filterSelectClassName,
} from '@/components/forms/field-styles'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { ROUTES } from '@/constants/routes'
import {
  AID_DISTRIBUTION_STATUSES,
  AID_DISTRIBUTION_TYPES,
} from '@/features/aid/constants'
import { useAidDistributions } from '@/hooks/useAidDistributions'
import type {
  AidDistributionStatus,
  AidDistributionType,
} from '@/types/entities'

type AidDistributionCreateSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function AidDistributionCreateSheet({
  open,
  onOpenChange,
}: AidDistributionCreateSheetProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const locale = useUiStore((state) => state.locale)
  const { create, isSaving } = useAidDistributions()

  const [name, setName] = useState('')
  const [type, setType] = useState<AidDistributionType>('FOOD')
  const [status, setStatus] = useState<AidDistributionStatus>('OPEN')
  const [distributionDate, setDistributionDate] = useState('')
  const [notes, setNotes] = useState('')

  function resetForm() {
    setName('')
    setType('FOOD')
    setStatus('OPEN')
    setDistributionDate('')
    setNotes('')
  }

  function handleOpenChange(next: boolean) {
    if (!next) resetForm()
    onOpenChange(next)
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      toast.error(t('aid.nameRequired'))
      return
    }
    try {
      const row = await create({
        name: trimmed,
        type,
        status,
        distributionDate: distributionDate || null,
        notes: notes.trim() || null,
      })
      toast.success(t('common.toast.created'))
      handleOpenChange(false)
      navigate(ROUTES.aidDetail(row.id))
    } catch {
      toast.error(t('aid.saveFailed'))
    }
  }

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent
        side={locale === 'ar' ? 'left' : 'right'}
        className="flex w-full flex-col gap-0 p-0 sm:max-w-md"
      >
        <SheetHeader className="border-b border-border px-4 py-3 text-start">
          <SheetTitle>{t('aid.newTitle')}</SheetTitle>
          <SheetDescription>{t('aid.newDescription')}</SheetDescription>
        </SheetHeader>

        <form
          onSubmit={(event) => void handleSubmit(event)}
          className="flex flex-1 flex-col"
        >
          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">
                {t('aid.fields.name')} *
              </span>
              <input
                className={fieldClassName}
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                autoFocus
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">
                  {t('aid.fields.type')} *
                </span>
                <select
                  className={filterSelectClassName}
                  value={type}
                  onChange={(event) =>
                    setType(event.target.value as AidDistributionType)
                  }
                >
                  {AID_DISTRIBUTION_TYPES.map((option) => (
                    <option key={option.value} value={option.value}>
                      {t(option.labelKey)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-sm font-medium">
                  {t('aid.fields.status')}
                </span>
                <select
                  className={filterSelectClassName}
                  value={status}
                  onChange={(event) =>
                    setStatus(event.target.value as AidDistributionStatus)
                  }
                >
                  {AID_DISTRIBUTION_STATUSES.map((option) => (
                    <option key={option.value} value={option.value}>
                      {t(option.labelKey)}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block space-y-1.5">
              <span className="text-sm font-medium">{t('aid.fields.date')}</span>
              <DateInput
                value={distributionDate}
                onChange={(event) => setDistributionDate(event.target.value)}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-medium">{t('common.notes')}</span>
              <textarea
                className={fieldClassName}
                rows={3}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />
            </label>
          </div>

          <div className="flex justify-end gap-2 border-t border-border px-4 py-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
            >
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? t('common.saving') : t('aid.create')}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  )
}

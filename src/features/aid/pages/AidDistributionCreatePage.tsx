import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  fieldClassName,
  filterSelectClassName,
} from '@/components/forms/field-styles'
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

export function AidDistributionCreatePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { create, isSaving } = useAidDistributions()

  const [name, setName] = useState('')
  const [type, setType] = useState<AidDistributionType>('FOOD')
  const [status, setStatus] = useState<AidDistributionStatus>('OPEN')
  const [distributionDate, setDistributionDate] = useState('')
  const [notes, setNotes] = useState('')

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
      navigate(ROUTES.aidDetail(row.id))
    } catch {
      toast.error(t('aid.saveFailed'))
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link to={ROUTES.aid}>
            <ArrowRight className="size-4 rotate-180 rtl:rotate-0" />
            {t('aid.back')}
          </Link>
        </Button>
      </div>

      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          {t('aid.newTitle')}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t('aid.newDescription')}
        </p>
      </div>

      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="space-y-4 rounded-xl border border-border bg-card p-4"
      >
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">{t('aid.fields.name')} *</span>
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
            <span className="text-sm font-medium">{t('aid.fields.type')} *</span>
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
          <input
            type="date"
            className={fieldClassName}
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

        <div className="flex justify-end gap-2">
          <Button asChild type="button" variant="outline">
            <Link to={ROUTES.aid}>{t('common.cancel')}</Link>
          </Button>
          <Button type="submit" disabled={isSaving}>
            {isSaving ? t('common.saving') : t('aid.create')}
          </Button>
        </div>
      </form>
    </div>
  )
}

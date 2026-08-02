import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { confirm } from '@/components/confirm-dialog'
import { FamilyHouseholdForm } from '@/features/families/components/FamilyHouseholdForm'
import { householdFormFromExisting } from '@/features/families/lib/household-mappers'
import type { HouseholdFormValues } from '@/features/families/schemas/household.schema'
import { ROUTES } from '@/constants/routes'
import { personDisplayName } from '@/constants/demographics'
import { useFamilies, useFamily } from '@/hooks/useFamilies'
import { usePeople } from '@/hooks/usePeople'
import { personHealthService } from '@/services/person-health.service'

export function FamilyDetailPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { familyId } = useParams<{ familyId: string }>()
  const { family, isLoading, notFound } = useFamily(familyId)
  const { people, isLoading: peopleLoading } = usePeople(familyId)
  const { saveHousehold, deleteFamily, isSaving, error } = useFamilies()
  const [initial, setInitial] = useState<HouseholdFormValues | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      if (!family || peopleLoading) return
      const healthEntries = await Promise.all(
        people.map(async (person) => {
          const links = await personHealthService.getLinks(person.id)
          return [person.id, links] as const
        }),
      )
      if (cancelled) return
      const healthByPersonId = Object.fromEntries(healthEntries)
      setInitial(householdFormFromExisting(family, people, healthByPersonId))
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [family, people, peopleLoading])

  if (!familyId) {
    return <Navigate to={ROUTES.families} replace />
  }

  if (isLoading || peopleLoading) {
    return <p className="text-sm text-muted-foreground">{t('families.loading')}</p>
  }

  if (notFound || !family) {
    return (
      <div className="space-y-3 text-start">
        <p className="text-sm text-muted-foreground">{t('families.notFound')}</p>
        <Button asChild type="button" variant="outline" size="sm">
          <Link to={ROUTES.families}>{t('families.back')}</Link>
        </Button>
      </div>
    )
  }

  if (!initial) {
    return <p className="text-sm text-muted-foreground">{t('families.loading')}</p>
  }

  const headPerson = people.find((person) => person.id === family.headPersonId)
  const headName = headPerson ? personDisplayName(headPerson) : null

  async function handleArchiveFamily() {
    const confirmed = await confirm({
      title: t('families.confirmArchiveTitle'),
      description: t('families.confirmArchiveDescription'),
      confirmLabel: t('families.archive'),
      variant: 'warning',
      icon: 'archive',
    })
    if (!confirmed || !familyId) return
    try {
      await deleteFamily(familyId)
      toast.success(t('families.toastArchived'))
      navigate(ROUTES.families)
    } catch {
      // Error is already surfaced via the families hook.
    }
  }

  return (
    <div className="space-y-6 text-start">
      <div className="space-y-3">
        <Button asChild type="button" variant="ghost" size="sm">
          <Link to={ROUTES.families}>
            <ArrowLeft data-icon="inline-start" />
            {t('families.back')}
          </Link>
        </Button>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              {headName
                ? t('families.detailTitle', { name: headName })
                : t('families.detailTitleNoHead')}
            </h1>
            <p className="text-sm text-muted-foreground">
              {t('household.editDescription')}
            </p>
          </div>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={isSaving}
            onClick={() => void handleArchiveFamily()}
          >
            {t('families.archiveFamily')}
          </Button>
        </div>
      </div>

      <FamilyHouseholdForm
        key={`${family.id}-${family.updatedAt}-${people.map((p) => p.id).join(',')}`}
        mode="edit"
        familyId={family.id}
        initial={initial}
        isSaving={isSaving}
        error={error}
        saveHousehold={saveHousehold}
        onSubmit={() => {
          toast.success(t('families.toastUpdated'))
          navigate(ROUTES.families)
        }}
      />
    </div>
  )
}

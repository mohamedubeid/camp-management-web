import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { FamilyHouseholdForm } from '@/features/families/components/FamilyHouseholdForm'
import { ROUTES } from '@/constants/routes'
import { useFamilies } from '@/hooks/useFamilies'
import { useSections } from '@/hooks/useSections'

export function FamilyCreatePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { sections } = useSections()
  const { saveHousehold, isSaving, error } = useFamilies()

  return (
    <div className="space-y-6 text-start">
      <div className="space-y-3">
        <Button asChild type="button" variant="ghost" size="sm">
          <Link to={ROUTES.families}>
            <ArrowLeft data-icon="inline-start" />
            {t('families.back')}
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {t('families.newTitle')}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t('household.createDescription')}
          </p>
        </div>
      </div>

      {sections.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {t('families.needSetup')}{' '}
          <Link to={ROUTES.settings} className="underline">
            {t('common.goToSettings')}
          </Link>
        </p>
      ) : (
        <FamilyHouseholdForm
          mode="create"
          isSaving={isSaving}
          error={error}
          saveHousehold={saveHousehold}
          onCancel={() => navigate(ROUTES.families)}
          onSubmit={(family) => {
            navigate(ROUTES.familyDetail(family.id))
          }}
        />
      )}
    </div>
  )
}

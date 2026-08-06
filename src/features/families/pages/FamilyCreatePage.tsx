import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { BackLink } from '@/components/common/BackLink'
import { FamilyHouseholdForm } from '@/features/families/components/FamilyHouseholdForm'
import { ROUTES } from '@/constants/routes'
import { useFamilies } from '@/hooks/useFamilies'
import { useSections } from '@/hooks/useSections'

export function FamilyCreatePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { isLoading: sectionsLoading } = useSections()
  const { saveHousehold, isSaving, error } = useFamilies()

  return (
    <div className="space-y-6 text-start">
      <div className="space-y-3">
        <BackLink to={ROUTES.families}>{t('families.back')}</BackLink>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {t('families.newTitle')}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t('household.createDescription')}
          </p>
        </div>
      </div>

      {sectionsLoading ? (
        <p className="text-sm text-muted-foreground">{t('families.loading')}</p>
      ) : (
        <FamilyHouseholdForm
          mode="create"
          isSaving={isSaving}
          error={error}
          saveHousehold={saveHousehold}
          onCancel={() => navigate(ROUTES.families)}
          onSubmit={() => {
            toast.success(t('families.toastCreated'))
            navigate(ROUTES.families)
          }}
        />
      )}
    </div>
  )
}

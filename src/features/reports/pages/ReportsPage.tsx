import { useTranslation } from 'react-i18next'

export function ReportsPage() {
  const { t } = useTranslation()

  return (
    <div className="space-y-2 text-start">
      <h1 className="text-2xl font-semibold tracking-tight">
        {t('reports.pageTitle')}
      </h1>
      <p className="text-sm text-muted-foreground">
        {t('reports.description')}
      </p>
    </div>
  )
}

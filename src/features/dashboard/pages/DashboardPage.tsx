import { useTranslation } from 'react-i18next'

import { useAppStore } from '@/app/store/app-store'

export function DashboardPage() {
  const { t } = useTranslation()
  const isOnline = useAppStore((state) => state.isOnline)
  const pendingSyncCount = useAppStore((state) => state.pendingSyncCount)
  const syncStatus = useAppStore((state) => state.syncStatus)
  const lastSyncError = useAppStore((state) => state.lastSyncError)
  const syncPausedForAuth = useAppStore((state) => state.syncPausedForAuth)

  return (
    <div className="space-y-2 text-start">
      <h1 className="text-2xl font-semibold tracking-tight">
        {t('dashboard.pageTitle')}
      </h1>
      <p className="text-sm text-muted-foreground">
        {t('dashboard.description')}
      </p>
      <ul className="mt-4 space-y-1 text-sm text-muted-foreground">
        <li>
          {t('dashboard.connection', {
            status: isOnline ? t('header.online') : t('header.offline'),
          })}
        </li>
        <li>{t('dashboard.syncStatus', { status: syncStatus })}</li>
        <li>{t('dashboard.pendingOps', { count: pendingSyncCount })}</li>
        {syncPausedForAuth ? <li>{t('dashboard.syncPaused')}</li> : null}
        {lastSyncError ? (
          <li>{t('dashboard.lastSyncNote', { note: lastSyncError })}</li>
        ) : null}
      </ul>
    </div>
  )
}

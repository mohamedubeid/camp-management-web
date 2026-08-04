import {
  Activity,
  ClipboardList,
  CloudOff,
  Tent,
  Users,
  UserRound,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

import { useAppStore } from '@/app/store/app-store'
import { PageHeader } from '@/components/common/PageHeader'
import { StatCard } from '@/components/common/StatCard'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ROUTES } from '@/constants/routes'
import { useCamps } from '@/hooks/useCamps'
import { useFamilies } from '@/hooks/useFamilies'
import { usePeople } from '@/hooks/usePeople'

export function DashboardPage() {
  const { t } = useTranslation()
  const isOnline = useAppStore((state) => state.isOnline)
  const pendingSyncCount = useAppStore((state) => state.pendingSyncCount)
  const syncStatus = useAppStore((state) => state.syncStatus)
  const lastSyncError = useAppStore((state) => state.lastSyncError)
  const syncPausedForAuth = useAppStore((state) => state.syncPausedForAuth)

  const { families } = useFamilies()
  const { people } = usePeople()
  const { camps } = useCamps()

  const syncBadgeVariant =
    syncStatus === 'error' || syncPausedForAuth
      ? 'destructive'
      : syncStatus === 'syncing'
        ? 'info'
        : pendingSyncCount > 0
          ? 'warning'
          : 'success'

  const syncLabel =
    syncStatus === 'syncing'
      ? t('dashboard.statusSyncing')
      : syncStatus === 'error' || syncPausedForAuth
        ? t('dashboard.statusError')
        : pendingSyncCount > 0
          ? t('dashboard.pendingOps')
          : t('dashboard.statusIdle')

  return (
    <div className="space-y-6 text-start">
      <PageHeader
        title={t('dashboard.pageTitle')}
        description={t('dashboard.description')}
        badge={
          <Badge variant={isOnline ? 'success' : 'warning'}>
            {isOnline
              ? t('dashboard.statusOnline')
              : t('dashboard.statusOffline')}
          </Badge>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title={t('dashboard.statFamilies')}
          value={families.length}
          icon={Users}
        />
        <StatCard
          title={t('dashboard.statPeople')}
          value={people.length}
          icon={UserRound}
          iconClassName="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
        />
        <StatCard
          title={t('dashboard.statCamps')}
          value={camps.length}
          icon={Tent}
          iconClassName="bg-amber-500/10 text-amber-800 dark:text-amber-300"
        />
        <StatCard
          title={t('dashboard.statPending')}
          value={pendingSyncCount}
          icon={CloudOff}
          iconClassName="bg-muted text-muted-foreground"
          description={syncLabel}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Activity className="size-4 text-primary" />
              {t('dashboard.syncStatus')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={syncBadgeVariant}>{syncLabel}</Badge>
              <Badge variant={isOnline ? 'success' : 'warning'}>
                {t('dashboard.connection')}:{' '}
                {isOnline
                  ? t('dashboard.statusOnline')
                  : t('dashboard.statusOffline')}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {t('dashboard.pendingOps')}:{' '}
              <span className="font-medium text-foreground tabular-nums">
                {pendingSyncCount}
              </span>
            </p>
            {syncPausedForAuth ? (
              <p className="text-sm text-amber-800 dark:text-amber-300">
                {t('dashboard.syncPaused')}
              </p>
            ) : null}
            {lastSyncError ? (
              <p className="text-sm text-destructive">
                {t('dashboard.lastSyncNote', { note: lastSyncError })}
              </p>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">{t('dashboard.quickActions')}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button asChild type="button" variant="outline" size="sm">
              <Link to={ROUTES.families}>
                <Users data-icon="inline-start" />
                {t('dashboard.viewFamilies')}
              </Link>
            </Button>
            <Button asChild type="button" variant="outline" size="sm">
              <Link to={ROUTES.people}>
                <UserRound data-icon="inline-start" />
                {t('dashboard.viewPeople')}
              </Link>
            </Button>
            <Button asChild type="button" variant="outline" size="sm">
              <Link to={ROUTES.reports}>
                <ClipboardList data-icon="inline-start" />
                {t('dashboard.viewReports')}
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

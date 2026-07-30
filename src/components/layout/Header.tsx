import { Menu, Plus, RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'

import { useAppStore } from '@/app/store/app-store'
import { useAuthStore } from '@/app/store/auth-store'
import { useUiStore } from '@/app/store/ui-store'
import { OfflineBadge } from '@/components/common/OfflineBadge'
import { Button } from '@/components/ui/button'
import { ROUTES } from '@/constants/routes'
import { useSections } from '@/hooks/useSections'
import { syncEngine } from '@/sync'

export function Header() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const toggleSidebar = useUiStore((state) => state.toggleSidebar)
  const session = useAuthStore((state) => state.session)
  const needsReauth = useAuthStore((state) => state.needsReauth)
  const hasToken = useAuthStore((state) => state.hasToken)
  const syncStatus = useAppStore((state) => state.syncStatus)
  const pendingSyncCount = useAppStore((state) => state.pendingSyncCount)
  const isOnline = useAppStore((state) => state.isOnline)
  const { sections } = useSections()

  const canSync = isOnline && hasToken && syncStatus !== 'syncing'

  return (
    <header className="border-b border-border bg-background">
      {needsReauth ? (
        <div className="flex items-center justify-between gap-2 bg-amber-500/10 px-4 py-2 text-sm text-amber-900 dark:text-amber-200">
          <span>{t('header.sessionExpired')}</span>
          <Button asChild type="button" variant="outline" size="sm">
            <Link to={ROUTES.login}>{t('header.signIn')}</Link>
          </Button>
        </div>
      ) : null}

      <div className="flex h-14 items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={toggleSidebar}
            aria-label={t('header.toggleNav')}
          >
            <Menu />
          </Button>

          <Button
            type="button"
            size="sm"
            disabled={sections.length === 0}
            title={
              sections.length === 0
                ? t('nav.newFamilyDisabled')
                : t('nav.newFamily')
            }
            onClick={() => navigate(ROUTES.familyNew)}
          >
            <Plus data-icon="inline-start" />
            {t('nav.newFamily')}
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <OfflineBadge />
          {pendingSyncCount > 0 ? (
            <span className="hidden text-xs text-muted-foreground sm:inline">
              {t('header.pending', { count: pendingSyncCount })}
            </span>
          ) : null}

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!canSync}
            title={
              !isOnline
                ? t('header.syncOffline')
                : needsReauth
                  ? t('header.syncNeedsReauth')
                  : t('header.syncReady')
            }
            onClick={() => void syncEngine.run({ reason: 'manual' })}
          >
            <RefreshCw
              data-icon="inline-start"
              className={syncStatus === 'syncing' ? 'animate-spin' : undefined}
            />
            {t('header.syncNow')}
            {pendingSyncCount > 0 ? ` (${pendingSyncCount})` : ''}
          </Button>

          <span className="hidden text-sm text-muted-foreground sm:inline">
            {session?.name ?? t('common.guest')}
          </span>
        </div>
      </div>
    </header>
  )
}

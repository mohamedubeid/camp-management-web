import { Bell, Menu, Plus, RefreshCw, UserRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'

import { useAppStore } from '@/app/store/app-store'
import { useAuthStore } from '@/app/store/auth-store'
import { useUiStore } from '@/app/store/ui-store'
import { OfflineBadge } from '@/components/common/OfflineBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ROUTES } from '@/constants/routes'
import { useSections } from '@/hooks/useSections'
import { syncEngine } from '@/sync'
import { cn } from '@/lib/utils'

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
  const isSyncing = syncStatus === 'syncing'

  return (
    <header className="shrink-0 border-b border-border bg-card/80 backdrop-blur-sm supports-backdrop-filter:bg-card/70">
      {needsReauth ? (
        <div className="flex items-center justify-between gap-2 border-b border-amber-500/20 bg-amber-500/10 px-4 py-2 text-sm text-amber-900 dark:text-amber-200">
          <span>{t('header.sessionExpired')}</span>
          <Button asChild type="button" variant="outline" size="sm">
            <Link to={ROUTES.login}>{t('header.signIn')}</Link>
          </Button>
        </div>
      ) : null}

      <div className="flex h-14 items-center justify-between gap-3 px-3 md:px-4">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={toggleSidebar}
            aria-label={t('header.toggleNav')}
          >
            <Menu className="size-4" />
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
            <span className="hidden sm:inline">{t('nav.newFamily')}</span>
          </Button>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <OfflineBadge className="hidden sm:inline-flex" />

          {pendingSyncCount > 0 ? (
            <Badge variant="warning" className="hidden tabular-nums md:inline-flex">
              {t('header.pending', { count: pendingSyncCount })}
            </Badge>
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
              className={cn(isSyncing && 'animate-spin')}
            />
            <span className="hidden sm:inline">{t('header.syncNow')}</span>
            {pendingSyncCount > 0 ? (
              <span className="tabular-nums">({pendingSyncCount})</span>
            ) : null}
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="hidden text-muted-foreground sm:inline-flex"
            aria-label={t('header.notifications')}
            disabled
          >
            <Bell className="size-4" />
          </Button>

          <div className="ms-1 flex items-center gap-2 rounded-lg border border-border bg-muted/40 py-1 ps-1 pe-2.5">
            <span className="flex size-7 items-center justify-center rounded-md bg-primary/10 text-primary">
              <UserRound className="size-3.5" />
            </span>
            <span className="hidden max-w-32 truncate text-sm font-medium text-foreground sm:inline">
              {session?.name ?? t('common.guest')}
            </span>
          </div>
        </div>
      </div>
    </header>
  )
}

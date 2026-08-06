import { ChevronDown, LogOut, Menu, Plus, RefreshCw, UserRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'

import { useAppStore } from '@/app/store/app-store'
import { useAuthStore } from '@/app/store/auth-store'
import { useUiStore } from '@/app/store/ui-store'
import { OfflineBadge } from '@/components/common/OfflineBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ROUTES } from '@/constants/routes'
import { useSections } from '@/hooks/useSections'
import { syncEngine } from '@/sync'
import { cn } from '@/lib/utils'

export function Header() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const toggleSidebar = useUiStore((state) => state.toggleSidebar)
  const toggleMobileNav = useUiStore((state) => state.toggleMobileNav)
  const session = useAuthStore((state) => state.session)
  const logout = useAuthStore((state) => state.logout)
  const needsReauth = useAuthStore((state) => state.needsReauth)
  const hasToken = useAuthStore((state) => state.hasToken)
  const syncStatus = useAppStore((state) => state.syncStatus)
  const pendingSyncCount = useAppStore((state) => state.pendingSyncCount)
  const isOnline = useAppStore((state) => state.isOnline)
  const { sections } = useSections()

  const canSync = isOnline && hasToken && syncStatus !== 'syncing'
  const isSyncing = syncStatus === 'syncing'
  const displayName = session?.name ?? t('common.guest')

  return (
    <header className="sticky top-0 z-30 shrink-0 border-b border-border bg-card/90 backdrop-blur-sm supports-backdrop-filter:bg-card/75">
      {needsReauth ? (
        <div className="flex items-center justify-between gap-2 border-b border-amber-500/20 bg-amber-500/10 px-3 py-2 text-sm text-amber-900 md:px-4 dark:text-amber-200">
          <span className="min-w-0 flex-1 text-start leading-snug">
            {t('header.sessionExpired')}
          </span>
          <Button asChild type="button" variant="outline" size="sm">
            <Link to={ROUTES.login}>{t('header.signIn')}</Link>
          </Button>
        </div>
      ) : null}

      <div className="flex h-12 items-center justify-between gap-2 px-2 sm:gap-3 sm:px-3 md:h-14 md:px-4">
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={toggleMobileNav}
            aria-label={t('header.toggleNav')}
          >
            <Menu className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="hidden md:inline-flex"
            onClick={toggleSidebar}
            aria-label={t('header.toggleNav')}
          >
            <Menu className="size-4" />
          </Button>

          <Button
            type="button"
            size="sm"
            className="h-8"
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

        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5 md:gap-2">
          <OfflineBadge className="hidden sm:inline-flex" />

          {pendingSyncCount > 0 ? (
            <Badge
              variant="warning"
              className="hidden tabular-nums md:inline-flex"
            >
              {t('header.pending', { count: pendingSyncCount })}
            </Badge>
          ) : null}

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8"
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
              <span className="tabular-nums text-xs">({pendingSyncCount})</span>
            ) : null}
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="ms-0.5 h-8 gap-1.5 border-border bg-muted/40 px-1.5 pe-2 hover:bg-muted sm:px-2"
              >
                <span className="flex size-6 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <UserRound className="size-3.5" />
                </span>
                <span className="hidden max-w-28 truncate text-sm font-medium sm:inline md:max-w-36">
                  {displayName}
                </span>
                <ChevronDown className="size-3.5 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-48">
              <DropdownMenuLabel className="font-normal">
                <p className="truncate text-sm font-medium text-foreground">
                  {displayName}
                </p>
                {session?.nationalId ? (
                  <p className="truncate text-xs font-normal text-muted-foreground">
                    {session.nationalId}
                  </p>
                ) : null}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => void logout()}
              >
                <LogOut />
                {t('header.logOut')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}

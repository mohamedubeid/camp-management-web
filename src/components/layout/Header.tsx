import { Menu, RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'

import { useAppStore } from '@/app/store/app-store'
import { useAuthStore } from '@/app/store/auth-store'
import { useUiStore } from '@/app/store/ui-store'
import { OfflineBadge } from '@/components/common/OfflineBadge'
import { Button } from '@/components/ui/button'
import { ROUTES } from '@/constants/routes'
import { syncEngine } from '@/sync'

export function Header() {
  const toggleSidebar = useUiStore((state) => state.toggleSidebar)
  const session = useAuthStore((state) => state.session)
  const needsReauth = useAuthStore((state) => state.needsReauth)
  const hasToken = useAuthStore((state) => state.hasToken)
  const logout = useAuthStore((state) => state.logout)
  const syncStatus = useAppStore((state) => state.syncStatus)
  const pendingSyncCount = useAppStore((state) => state.pendingSyncCount)
  const isOnline = useAppStore((state) => state.isOnline)

  const canSync = isOnline && hasToken && syncStatus !== 'syncing'

  return (
    <header className="border-b border-border bg-background">
      {needsReauth ? (
        <div className="flex items-center justify-between gap-2 bg-amber-500/10 px-4 py-2 text-sm text-amber-900 dark:text-amber-200">
          <span>
            Session expired. Local data is safe — sign in again to synchronize.
          </span>
          <Button asChild type="button" variant="outline" size="sm">
            <Link to={ROUTES.login}>Sign in</Link>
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
            aria-label="Toggle navigation"
          >
            <Menu />
          </Button>
          <OfflineBadge />
          {pendingSyncCount > 0 ? (
            <span className="hidden text-xs text-muted-foreground sm:inline">
              Pending: {pendingSyncCount}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!canSync}
            title={
              !isOnline
                ? 'Connect to the internet to sync'
                : needsReauth
                  ? 'Sign in again to sync'
                  : 'Synchronize now'
            }
            onClick={() => void syncEngine.run({ reason: 'manual' })}
          >
            <RefreshCw
              data-icon="inline-start"
              className={syncStatus === 'syncing' ? 'animate-spin' : undefined}
            />
            Sync Now
            {pendingSyncCount > 0 ? ` (${pendingSyncCount})` : ''}
          </Button>

          <span className="hidden text-sm text-muted-foreground sm:inline">
            {session?.name ?? 'Guest'}
          </span>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void logout()}
          >
            Log out
          </Button>
        </div>
      </div>
    </header>
  )
}

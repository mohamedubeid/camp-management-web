import { Menu, RefreshCw } from 'lucide-react'

import { useAppStore } from '@/app/store/app-store'
import { useAuthStore } from '@/app/store/auth-store'
import { useUiStore } from '@/app/store/ui-store'
import { OfflineBadge } from '@/components/common/OfflineBadge'
import { Button } from '@/components/ui/button'
import { syncEngine } from '@/sync'

export function Header() {
  const toggleSidebar = useUiStore((state) => state.toggleSidebar)
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)
  const syncStatus = useAppStore((state) => state.syncStatus)
  const pendingSyncCount = useAppStore((state) => state.pendingSyncCount)
  const isOnline = useAppStore((state) => state.isOnline)

  return (
    <header className="flex h-14 items-center justify-between border-b border-border bg-background px-4">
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
      </div>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!isOnline || syncStatus === 'syncing'}
          onClick={() => void syncEngine.run()}
        >
          <RefreshCw
            data-icon="inline-start"
            className={syncStatus === 'syncing' ? 'animate-spin' : undefined}
          />
          Sync
          {pendingSyncCount > 0 ? ` (${pendingSyncCount})` : ''}
        </Button>

        <span className="hidden text-sm text-muted-foreground sm:inline">
          {user?.name ?? 'Guest'}
        </span>

        <Button type="button" variant="ghost" size="sm" onClick={() => void logout()}>
          Log out
        </Button>
      </div>
    </header>
  )
}

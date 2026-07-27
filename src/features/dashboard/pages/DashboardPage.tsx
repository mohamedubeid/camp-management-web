import { useAppStore } from '@/app/store/app-store'

export function DashboardPage() {
  const isOnline = useAppStore((state) => state.isOnline)
  const pendingSyncCount = useAppStore((state) => state.pendingSyncCount)
  const syncStatus = useAppStore((state) => state.syncStatus)
  const lastSyncError = useAppStore((state) => state.lastSyncError)
  const syncPausedForAuth = useAppStore((state) => state.syncPausedForAuth)

  return (
    <div className="space-y-2 text-left">
      <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
      <p className="text-sm text-muted-foreground">
        Offline-first foundation is ready. Domain modules can be built on Dexie
        next.
      </p>
      <ul className="mt-4 space-y-1 text-sm text-muted-foreground">
        <li>Connection: {isOnline ? 'online' : 'offline'}</li>
        <li>Sync status: {syncStatus}</li>
        <li>Pending sync operations: {pendingSyncCount}</li>
        {syncPausedForAuth ? (
          <li>Sync paused — sign in again to resume</li>
        ) : null}
        {lastSyncError ? <li>Last sync note: {lastSyncError}</li> : null}
      </ul>
    </div>
  )
}

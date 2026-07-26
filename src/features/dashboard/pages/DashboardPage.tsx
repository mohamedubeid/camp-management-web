import { useAppStore } from '@/app/store/app-store'

export function DashboardPage() {
  const isOnline = useAppStore((state) => state.isOnline)
  const pendingSyncCount = useAppStore((state) => state.pendingSyncCount)
  const syncStatus = useAppStore((state) => state.syncStatus)

  return (
    <div className="space-y-2 text-left">
      <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
      <p className="text-sm text-muted-foreground">
        Foundation is ready. Domain modules can be built on Dexie next.
      </p>
      <ul className="mt-4 space-y-1 text-sm text-muted-foreground">
        <li>Connection: {isOnline ? 'online' : 'offline'}</li>
        <li>Sync status: {syncStatus}</li>
        <li>Pending sync operations: {pendingSyncCount}</li>
      </ul>
    </div>
  )
}

export const STORAGE_KEYS = {
  /** Full AuthSession JSON (token + user identity). */
  authSession: 'cms.auth.session',
  lastSyncAt: 'cms.sync.lastAt',
  /** UI locale (`ar` | `en`). */
  locale: 'cms.ui.locale',
  /** Prefix for DataGrid column visibility (`.${tableId}`). */
  columnVisibility: 'cms.ui.columnVisibility',
} as const

export function columnVisibilityStorageKey(tableId: string) {
  return `${STORAGE_KEYS.columnVisibility}.${tableId}`
}

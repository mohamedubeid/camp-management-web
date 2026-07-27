export const STORAGE_KEYS = {
  /** Full AuthSession JSON (token + user identity). */
  authSession: 'cms.auth.session',
  lastSyncAt: 'cms.sync.lastAt',
  /** UI locale (`ar` | `en`). */
  locale: 'cms.ui.locale',
} as const

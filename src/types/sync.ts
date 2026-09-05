export type SyncOperation = 'create' | 'update' | 'delete'

export type SyncQueueStatus = 'pending' | 'processing' | 'failed' | 'done'

export type SyncEntityType =
  | 'users'
  | 'camps'
  | 'sections'
  | 'governorates'
  | 'cities'
  | 'families'
  | 'people'
  | 'diseases'
  | 'disability_types'
  | 'special_conditions'
  | 'person_diseases'
  | 'person_disabilities'
  | 'person_special_conditions'
  | 'needs'
  | 'person_needs'
  | 'aid_distributions'
  | 'aid_distribution_families'

export interface SyncQueueItem {
  id: string
  entityType: SyncEntityType
  entityId: string
  operation: SyncOperation
  payload: unknown
  createdAt: string
  attempts: number
  lastError: string | null
  status: SyncQueueStatus
}

export type SyncEngineStatus =
  | 'idle'
  | 'syncing'
  | 'error'
  | 'auth_required'
  | 'paused'

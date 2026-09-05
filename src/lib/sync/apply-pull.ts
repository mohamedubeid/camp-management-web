import { db } from '@/lib/db'
import { keysToCamel } from '@/lib/sync/case-map'
import type { SyncEntityType } from '@/types/sync'
import type { SyncStatus } from '@/types/entities'

type SoftEntity = {
  id: string
  createdAt: string
  updatedAt: string
  deletedAt: string | null
  syncStatus: SyncStatus
  [key: string]: unknown
}

/** Soft-delete / archive entities — upsert including tombstones. */
const ARCHIVE_TABLES: SyncEntityType[] = ['families', 'users']

/** Hard-delete entities — prune local rows missing from server (unless pending). */
const HARD_DELETE_TABLES: SyncEntityType[] = [
  'camps',
  'sections',
  'governorates',
  'cities',
  'people',
  'diseases',
  'disability_types',
  'special_conditions',
  'needs',
  'aid_distributions',
  'aid_distribution_families',
]

const JUNCTION_TABLES: SyncEntityType[] = [
  'person_diseases',
  'person_disabilities',
  'person_special_conditions',
  'person_needs',
]

function isoOrNull(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null
  if (typeof value === 'string') return value
  return String(value)
}

function isoOrNow(value: unknown): string {
  return isoOrNull(value) ?? new Date().toISOString()
}

function normalizeSoftEntity(raw: Record<string, unknown>): SoftEntity {
  const { syncStatus: _ignored, password: _pw, ...rest } = raw
  return {
    ...rest,
    id: String(raw.id),
    createdAt: isoOrNow(raw.createdAt),
    updatedAt: isoOrNow(raw.updatedAt),
    deletedAt: isoOrNull(raw.deletedAt),
    syncStatus: 'synced',
  }
}

async function putUuidEntity(
  table: SyncEntityType,
  row: SoftEntity,
): Promise<void> {
  await db.table(table).put(row)
}

async function upsertRows(
  entityType: SyncEntityType,
  rows: unknown[],
): Promise<Set<string>> {
  const serverIds = new Set<string>()

  for (const raw of rows) {
    const camel = keysToCamel(raw) as Record<string, unknown>
    const entity = normalizeSoftEntity(camel)
    serverIds.add(entity.id)

    const existing = (await db.table(entityType).get(entity.id)) as
      | SoftEntity
      | undefined
    if (
      existing &&
      existing.syncStatus === 'pending' &&
      new Date(existing.updatedAt).getTime() >
        new Date(entity.updatedAt).getTime()
    ) {
      continue
    }

    await putUuidEntity(entityType, entity)
  }

  return serverIds
}

async function pruneHardDeleted(
  entityType: SyncEntityType,
  serverIds: Set<string>,
): Promise<void> {
  const locals = (await db.table(entityType).toArray()) as SoftEntity[]
  for (const local of locals) {
    if (serverIds.has(local.id)) continue
    if (local.syncStatus === 'pending') continue
    await db.table(entityType).delete(local.id)
  }
}

async function replaceJunctions(
  entityType: SyncEntityType,
  rows: Record<string, unknown>[],
): Promise<void> {
  if (entityType === 'person_diseases') {
    await db.person_diseases.clear()
    await db.person_diseases.bulkPut(
      rows.map((r) => ({
        personId: String(r.personId),
        diseaseId: String(r.diseaseId),
      })),
    )
    return
  }

  if (entityType === 'person_disabilities') {
    await db.person_disabilities.clear()
    await db.person_disabilities.bulkPut(
      rows.map((r) => ({
        personId: String(r.personId),
        disabilityTypeId: String(r.disabilityTypeId),
      })),
    )
    return
  }

  if (entityType === 'person_special_conditions') {
    await db.person_special_conditions.clear()
    await db.person_special_conditions.bulkPut(
      rows.map((r) => ({
        personId: String(r.personId),
        specialConditionId: String(r.specialConditionId),
        notes: (r.notes as string | null | undefined) ?? null,
      })),
    )
    return
  }

  if (entityType === 'person_needs') {
    await db.person_needs.clear()
    await db.person_needs.bulkPut(
      rows.map((r) => ({
        personId: String(r.personId),
        needId: String(r.needId),
      })),
    )
  }
}

export type SyncPullPayload = {
  synced_at?: string
  syncedAt?: string
  data: Record<string, unknown[]>
}

/**
 * Apply a server pull snapshot into Dexie.
 * - Families/users: upsert (incl. soft-delete tombstones).
 * - Other UUID tables: upsert + prune rows removed on server (hard delete).
 * - Junctions: full replace.
 */
export async function applyPullSnapshot(payload: SyncPullPayload): Promise<void> {
  const data = payload.data ?? {}

  await db.transaction(
    'rw',
    [
      db.users,
      db.camps,
      db.sections,
      db.governorates,
      db.cities,
      db.families,
      db.people,
      db.diseases,
      db.disability_types,
      db.special_conditions,
      db.needs,
      db.person_diseases,
      db.person_disabilities,
      db.person_special_conditions,
      db.person_needs,
      db.aid_distributions,
      db.aid_distribution_families,
    ],
    async () => {
      for (const entityType of ARCHIVE_TABLES) {
        const rows = data[entityType]
        if (!Array.isArray(rows)) continue
        await upsertRows(entityType, rows)
      }

      for (const entityType of HARD_DELETE_TABLES) {
        const rows = data[entityType]
        if (!Array.isArray(rows)) continue
        const serverIds = await upsertRows(entityType, rows)
        await pruneHardDeleted(entityType, serverIds)
      }

      for (const entityType of JUNCTION_TABLES) {
        const rows = data[entityType]
        if (!Array.isArray(rows)) continue
        const camelRows = rows.map(
          (r) => keysToCamel(r) as Record<string, unknown>,
        )
        await replaceJunctions(entityType, camelRows)
      }
    },
  )
}

export async function markEntitiesSynced(
  entityType: SyncEntityType,
  entityId: string,
): Promise<void> {
  if (JUNCTION_TABLES.includes(entityType)) return

  const existing = (await db.table(entityType).get(entityId)) as
    | SoftEntity
    | undefined
  if (!existing) return

  await db.table(entityType).put({
    ...existing,
    syncStatus: 'synced',
  })
}

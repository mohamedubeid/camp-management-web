import { db } from '@/lib/db'
import type { Person } from '@/types/entities'

export const NATIONAL_ID_UNIQUE_MESSAGE = 'validation.nationalIdUnique'

/** Active person that currently owns this national ID, if any. */
export async function findActiveByNationalId(
  nationalId: string,
): Promise<Person | undefined> {
  const trimmed = nationalId.trim()
  if (!trimmed) return undefined

  return db.people
    .where('nationalId')
    .equals(trimmed)
    .filter((person) => person.deletedAt === null)
    .first()
}

/**
 * Throws if another active person already owns this national ID.
 * Empty / null IDs are allowed (optional field for some roles).
 */
export async function assertNationalIdAvailable(
  nationalId: string | null | undefined,
  excludePersonId?: string,
): Promise<void> {
  const trimmed = nationalId?.trim() ?? ''
  if (!trimmed) return

  const owner = await findActiveByNationalId(trimmed)
  if (owner && owner.id !== excludePersonId) {
    throw new Error(NATIONAL_ID_UNIQUE_MESSAGE)
  }
}

import { db } from '@/lib/db'
import { createId } from '@/lib/utils'
import { assertNationalIdAvailable } from '@/lib/validation/national-id'
import type { EntityInput, FamilyRole, Person } from '@/types/entities'
import {
  assertActiveEntity,
  createSyncMeta,
  enqueueSyncOp,
  touchSyncMeta,
} from '@/repositories/base.repository'

export type PersonInput = Omit<
  EntityInput<Person>,
  'student' | 'isPregnant' | 'isBreastfeeding' | 'isDeceased'
> & {
  student?: boolean
  isPregnant?: boolean
  isBreastfeeding?: boolean
  isDeceased?: boolean
}

async function assertSingleFamilyProviderUnique(
  familyId: string,
  familyRole: FamilyRole | undefined,
  exceptPersonId?: string,
): Promise<void> {
  if (familyRole !== 'SINGLE_FAMILY_PROVIDER') return

  const members = await personRepository.listByFamily(familyId)
  const other = members.find(
    (person) =>
      person.familyRole === 'SINGLE_FAMILY_PROVIDER' &&
      person.id !== exceptPersonId,
  )
  if (other) {
    throw new Error('validation.singleFamilyProviderUnique')
  }
}

export const personRepository = {
  async listActive(): Promise<Person[]> {
    return db.people.filter((person) => person.deletedAt === null).toArray()
  },

  /** Active people whose family is not archived. */
  async listActiveInActiveFamilies(): Promise<Person[]> {
    const activeFamilyIds = new Set(
      (
        await db.families
          .filter((family) => family.deletedAt === null)
          .toArray()
      ).map((family) => family.id),
    )

    return db.people
      .filter(
        (person) =>
          person.deletedAt === null && activeFamilyIds.has(person.familyId),
      )
      .toArray()
  },

  async listByFamily(familyId: string): Promise<Person[]> {
    return db.people
      .where('familyId')
      .equals(familyId)
      .filter((person) => person.deletedAt === null)
      .toArray()
  },

  async getById(id: string): Promise<Person | undefined> {
    return db.people.get(id)
  },

  async create(input: PersonInput): Promise<Person> {
    await assertNationalIdAvailable(input.nationalId)
    await assertSingleFamilyProviderUnique(input.familyId, input.familyRole)

    const person: Person = {
      id: createId(),
      ...input,
      student: input.student ?? false,
      isPregnant: input.isPregnant ?? false,
      isBreastfeeding: input.isBreastfeeding ?? false,
      isDeceased: input.isDeceased ?? false,
      ...createSyncMeta(),
    }

    await db.transaction('rw', db.people, db.sync_queue, async () => {
      await db.people.add(person)
      await enqueueSyncOp({
        entityType: 'people',
        entityId: person.id,
        operation: 'create',
        payload: person,
      })
    })

    return person
  },

  async update(id: string, patch: Partial<PersonInput>): Promise<Person> {
    const existing = assertActiveEntity(await db.people.get(id), 'Person')

    const updated: Person = {
      ...existing,
      ...patch,
      ...touchSyncMeta(existing),
      id: existing.id,
      createdAt: existing.createdAt,
    }

    await assertNationalIdAvailable(updated.nationalId, id)
    await assertSingleFamilyProviderUnique(
      updated.familyId,
      updated.familyRole,
      id,
    )

    await db.transaction('rw', db.people, db.sync_queue, async () => {
      await db.people.put(updated)
      await enqueueSyncOp({
        entityType: 'people',
        entityId: updated.id,
        operation: 'update',
        payload: updated,
      })
    })

    return updated
  },

  async softDelete(id: string): Promise<void> {
    // People are hard-deleted (no person archive). Prefer personService.remove.
    await personRepository.hardDelete(id)
  },

  async listByFamilyIncludingDeleted(familyId: string): Promise<Person[]> {
    return db.people.where('familyId').equals(familyId).toArray()
  },

  async hardDelete(id: string): Promise<void> {
    const existing = await db.people.get(id)
    if (!existing) return

    await db.transaction('rw', db.people, db.sync_queue, async () => {
      await db.people.delete(id)
      await enqueueSyncOp({
        entityType: 'people',
        entityId: id,
        operation: 'delete',
        payload: { id },
      })
    })
  },
}

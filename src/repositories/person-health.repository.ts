import { db } from '@/lib/db'
import type {
  PersonDisability,
  PersonDisease,
  PersonNeed,
  PersonSpecialCondition,
} from '@/types/entities'
import { enqueueSyncOp } from '@/repositories/base.repository'

function junctionId(parts: string[]): string {
  return parts.join(':')
}

export const personHealthRepository = {
  async listAllDiseases(): Promise<PersonDisease[]> {
    return db.person_diseases.toArray()
  },

  async listAllDisabilities(): Promise<PersonDisability[]> {
    return db.person_disabilities.toArray()
  },

  async listAllSpecialConditions(): Promise<PersonSpecialCondition[]> {
    return db.person_special_conditions.toArray()
  },

  async listAllNeeds(): Promise<PersonNeed[]> {
    return db.person_needs.toArray()
  },

  async listDiseases(personId: string): Promise<PersonDisease[]> {
    return db.person_diseases.where('personId').equals(personId).toArray()
  },

  async addDisease(row: PersonDisease): Promise<PersonDisease> {
    await db.transaction('rw', db.person_diseases, db.sync_queue, async () => {
      await db.person_diseases.put(row)
      await enqueueSyncOp({
        entityType: 'person_diseases',
        entityId: junctionId([row.personId, row.diseaseId]),
        operation: 'create',
        payload: row,
      })
    })
    return row
  },

  async removeDisease(personId: string, diseaseId: string): Promise<void> {
    await db.transaction('rw', db.person_diseases, db.sync_queue, async () => {
      await db.person_diseases.delete([personId, diseaseId])
      await enqueueSyncOp({
        entityType: 'person_diseases',
        entityId: junctionId([personId, diseaseId]),
        operation: 'delete',
        payload: { personId, diseaseId },
      })
    })
  },

  async listDisabilities(personId: string): Promise<PersonDisability[]> {
    return db.person_disabilities.where('personId').equals(personId).toArray()
  },

  async addDisability(row: PersonDisability): Promise<PersonDisability> {
    await db.transaction(
      'rw',
      db.person_disabilities,
      db.sync_queue,
      async () => {
        await db.person_disabilities.put(row)
        await enqueueSyncOp({
          entityType: 'person_disabilities',
          entityId: junctionId([row.personId, row.disabilityTypeId]),
          operation: 'create',
          payload: row,
        })
      },
    )
    return row
  },

  async removeDisability(
    personId: string,
    disabilityTypeId: string,
  ): Promise<void> {
    await db.transaction(
      'rw',
      db.person_disabilities,
      db.sync_queue,
      async () => {
        await db.person_disabilities.delete([personId, disabilityTypeId])
        await enqueueSyncOp({
          entityType: 'person_disabilities',
          entityId: junctionId([personId, disabilityTypeId]),
          operation: 'delete',
          payload: { personId, disabilityTypeId },
        })
      },
    )
  },

  async listSpecialConditions(
    personId: string,
  ): Promise<PersonSpecialCondition[]> {
    return db.person_special_conditions
      .where('personId')
      .equals(personId)
      .toArray()
  },

  async addSpecialCondition(
    row: PersonSpecialCondition,
  ): Promise<PersonSpecialCondition> {
    await db.transaction(
      'rw',
      db.person_special_conditions,
      db.sync_queue,
      async () => {
        await db.person_special_conditions.put(row)
        await enqueueSyncOp({
          entityType: 'person_special_conditions',
          entityId: junctionId([row.personId, row.specialConditionId]),
          operation: 'create',
          payload: row,
        })
      },
    )
    return row
  },

  async removeSpecialCondition(
    personId: string,
    specialConditionId: string,
  ): Promise<void> {
    await db.transaction(
      'rw',
      db.person_special_conditions,
      db.sync_queue,
      async () => {
        await db.person_special_conditions.delete([
          personId,
          specialConditionId,
        ])
        await enqueueSyncOp({
          entityType: 'person_special_conditions',
          entityId: junctionId([personId, specialConditionId]),
          operation: 'delete',
          payload: { personId, specialConditionId },
        })
      },
    )
  },

  async listNeeds(personId: string): Promise<PersonNeed[]> {
    return db.person_needs.where('personId').equals(personId).toArray()
  },

  async addNeed(row: PersonNeed): Promise<PersonNeed> {
    await db.transaction('rw', db.person_needs, db.sync_queue, async () => {
      await db.person_needs.put(row)
      await enqueueSyncOp({
        entityType: 'person_needs',
        entityId: junctionId([row.personId, row.needId]),
        operation: 'create',
        payload: row,
      })
    })
    return row
  },

  async removeNeed(personId: string, needId: string): Promise<void> {
    await db.transaction('rw', db.person_needs, db.sync_queue, async () => {
      await db.person_needs.delete([personId, needId])
      await enqueueSyncOp({
        entityType: 'person_needs',
        entityId: junctionId([personId, needId]),
        operation: 'delete',
        payload: { personId, needId },
      })
    })
  },
}

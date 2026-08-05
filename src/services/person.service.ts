import { familyRepository } from '@/repositories/family.repository'
import {
  personRepository,
  type PersonInput,
} from '@/repositories/person.repository'

export const personService = {
  /** Active people in non-archived families (default list for UI). */
  list: () => personRepository.listActiveInActiveFamilies(),
  /** All non-deleted people, including members of archived families. */
  listAllActive: () => personRepository.listActive(),
  listByFamily: (familyId: string) => personRepository.listByFamily(familyId),
  getById: (id: string) => personRepository.getById(id),
  create: (input: PersonInput) => personRepository.create(input),
  update: (id: string, patch: Partial<PersonInput>) =>
    personRepository.update(id, patch),

  async softDelete(id: string): Promise<void> {
    const person = await personRepository.getById(id)
    if (!person || person.deletedAt) return

    await personRepository.softDelete(id)

    const family = await familyRepository.getById(person.familyId)
    if (family?.headPersonId === id) {
      await familyRepository.update(family.id, { headPersonId: null })
    }
  },

  async createAndMaybeSetHead(
    input: PersonInput,
    setAsHead: boolean,
  ): Promise<void> {
    const person = await personRepository.create(input)
    if (setAsHead) {
      await familyRepository.update(person.familyId, {
        headPersonId: person.id,
      })
    }
  },
}

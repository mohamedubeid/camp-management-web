import {
  familyRepository,
  type FamilyInput,
} from '@/repositories/family.repository'
import { personRepository } from '@/repositories/person.repository'

export const familyService = {
  list: () => familyRepository.listActive(),
  listBySection: (sectionId: string) =>
    familyRepository.listBySection(sectionId),
  getById: (id: string) => familyRepository.getById(id),
  create: (input: FamilyInput) => familyRepository.create(input),
  update: (id: string, patch: Partial<FamilyInput>) =>
    familyRepository.update(id, patch),
  softDelete: (id: string) => familyRepository.softDelete(id),

  async setHeadPerson(
    familyId: string,
    headPersonId: string | null,
  ): Promise<void> {
    if (headPersonId) {
      const person = await personRepository.getById(headPersonId)
      if (!person || person.deletedAt || person.familyId !== familyId) {
        throw new Error('Head of household must be a member of this family')
      }
    }

    await familyRepository.update(familyId, { headPersonId })
  },
}

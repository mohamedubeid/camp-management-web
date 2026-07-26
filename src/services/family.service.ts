import {
  familyRepository,
  type FamilyInput,
} from '@/repositories/family.repository'

export const familyService = {
  list: () => familyRepository.listActive(),
  listBySection: (sectionId: string) =>
    familyRepository.listBySection(sectionId),
  getById: (id: string) => familyRepository.getById(id),
  create: (input: FamilyInput) => familyRepository.create(input),
  update: (id: string, patch: Partial<FamilyInput>) =>
    familyRepository.update(id, patch),
  softDelete: (id: string) => familyRepository.softDelete(id),
}

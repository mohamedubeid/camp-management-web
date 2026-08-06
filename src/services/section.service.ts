import { familyRepository } from '@/repositories/family.repository'
import {
  sectionRepository,
  type SectionInput,
} from '@/repositories/section.repository'

export const sectionService = {
  list: () => sectionRepository.listActive(),
  listByCamp: (campId: string) => sectionRepository.listByCamp(campId),
  getById: (id: string) => sectionRepository.getById(id),
  create: (input: SectionInput) => sectionRepository.create(input),
  update: (id: string, patch: Partial<SectionInput>) =>
    sectionRepository.update(id, patch),

  /** Hard delete. Blocked while the section still has families. */
  async softDelete(id: string): Promise<void> {
    const families = await familyRepository.listBySection(id)
    if (families.length > 0) {
      throw new Error('settings.sections.deleteHasFamilies')
    }
    await sectionRepository.softDelete(id)
  },
}

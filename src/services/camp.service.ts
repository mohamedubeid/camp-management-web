import {
  campRepository,
  type CampInput,
} from '@/repositories/camp.repository'
import { sectionRepository } from '@/repositories/section.repository'

export const campService = {
  list: () => campRepository.listActive(),
  getById: (id: string) => campRepository.getById(id),
  create: (input: CampInput) => campRepository.create(input),
  update: (id: string, patch: Partial<CampInput>) =>
    campRepository.update(id, patch),

  /** Hard delete. Blocked while the camp still has sections. */
  async softDelete(id: string): Promise<void> {
    const sections = await sectionRepository.listByCamp(id)
    if (sections.length > 0) {
      throw new Error('settings.camps.deleteHasSections')
    }
    await campRepository.softDelete(id)
  },
}

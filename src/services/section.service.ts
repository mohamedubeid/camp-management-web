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
  softDelete: (id: string) => sectionRepository.softDelete(id),
}

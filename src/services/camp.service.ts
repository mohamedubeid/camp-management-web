import {
  campRepository,
  type CampInput,
} from '@/repositories/camp.repository'

export const campService = {
  list: () => campRepository.listActive(),
  getById: (id: string) => campRepository.getById(id),
  create: (input: CampInput) => campRepository.create(input),
  update: (id: string, patch: Partial<CampInput>) =>
    campRepository.update(id, patch),
  softDelete: (id: string) => campRepository.softDelete(id),
}

import {
  personRepository,
  type PersonInput,
} from '@/repositories/person.repository'

export const personService = {
  list: () => personRepository.listActive(),
  listByFamily: (familyId: string) => personRepository.listByFamily(familyId),
  getById: (id: string) => personRepository.getById(id),
  create: (input: PersonInput) => personRepository.create(input),
  update: (id: string, patch: Partial<PersonInput>) =>
    personRepository.update(id, patch),
  softDelete: (id: string) => personRepository.softDelete(id),
}

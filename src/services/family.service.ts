import {
  familyRepository,
  type FamilyInput,
} from '@/repositories/family.repository'
import { personRepository } from '@/repositories/person.repository'
import { aidDistributionRepository } from '@/repositories/aid-distribution.repository'
import { personHealthService } from '@/services/person-health.service'
import type { HouseholdSaveInput } from '@/features/families/lib/household-mappers'
import { pickHeadPersonId } from '@/features/families/schemas/household.schema'
import type { Family, FamilyRole } from '@/types/entities'

export const familyService = {
  list: () => familyRepository.listActive(),
  listBySection: (sectionId: string) =>
    familyRepository.listBySection(sectionId),
  getById: (id: string) => familyRepository.getById(id),
  create: (input: FamilyInput) => familyRepository.create(input),
  update: (id: string, patch: Partial<FamilyInput>) =>
    familyRepository.update(id, patch),
  softDelete: (id: string) => familyRepository.softDelete(id),
  listArchived: () => familyRepository.listArchived(),
  restore: (id: string) => familyRepository.restore(id),

  async hardDelete(id: string): Promise<void> {
    const aidEntries = (
      await aidDistributionRepository.listAllActiveEntries()
    ).filter((entry) => entry.familyId === id)

    for (const entry of aidEntries) {
      await aidDistributionRepository.removeEntry(entry.id)
    }

    const people = await personRepository.listByFamilyIncludingDeleted(id)
    for (const person of people) {
      await personHealthService.replaceLinks(person.id, {
        diseaseIds: [],
        disabilityIds: [],
        specialConditions: [],
        needIds: [],
      })
      await personRepository.hardDelete(person.id)
    }
    await familyRepository.hardDelete(id)
  },

  async setHeadPerson(
    familyId: string,
    headPersonId: string | null,
  ): Promise<void> {
    if (headPersonId) {
      const person = await personRepository.getById(headPersonId)
      if (!person || person.deletedAt || person.familyId !== familyId) {
        throw new Error('families.errors.headMustBeMember')
      }
    }

    await familyRepository.update(familyId, { headPersonId })
  },

  async saveHousehold(input: HouseholdSaveInput): Promise<Family> {
    if (input.members.length === 0) {
      throw new Error('validation.membersRequired')
    }

    // Never clear head here — that used to enqueue a syncable null head.
    const familyFields = {
      sectionId: input.sectionId,
      phone: input.phone,
      alternatePhone: input.alternatePhone,
      originalGovernorateId: input.originalGovernorateId,
      originalCityId: input.originalCityId,
      originalAddressDetails: input.originalAddressDetails,
      notes: input.notes,
    }

    const isCreate = !input.familyId
    let family: Family

    if (input.familyId) {
      const existing = await familyRepository.getById(input.familyId)
      if (!existing || existing.deletedAt) {
        throw new Error('families.errors.notFoundOrDeleted')
      }
      // Edit: update contact/section only; keep existing headPersonId.
      family = (await familyRepository.update(input.familyId, familyFields))!
    } else {
      // Create: head is unknown until members exist.
      family = await familyRepository.create({
        ...familyFields,
        headPersonId: null,
      })
    }

    const existingPeople = input.familyId
      ? await personRepository.listByFamily(family.id)
      : []
    const keptIds = new Set(
      input.members
        .map((member) => member.id)
        .filter((id): id is string => Boolean(id)),
    )

    for (const person of existingPeople) {
      if (!keptIds.has(person.id)) {
        await personHealthService.replaceLinks(person.id, {
          diseaseIds: [],
          disabilityIds: [],
          specialConditions: [],
          needIds: [],
        })
        await personRepository.hardDelete(person.id)
      }
    }

    const savedByIndex: ({ id: string; familyRole: FamilyRole } | undefined)[] =
      []

    // Demote existing providers before assigning a new one in the same save.
    const saveIndexes = [
      ...input.members
        .map((_, index) => index)
        .filter(
          (index) =>
            input.members[index]!.person.familyRole !==
            'SINGLE_FAMILY_PROVIDER',
        ),
      ...input.members
        .map((_, index) => index)
        .filter(
          (index) =>
            input.members[index]!.person.familyRole ===
            'SINGLE_FAMILY_PROVIDER',
        ),
    ]

    for (const index of saveIndexes) {
      const member = input.members[index]!
      const personInput = { ...member.person, familyId: family.id }

      let personId = member.id
      if (personId) {
        const existing = await personRepository.getById(personId)
        if (!existing || existing.deletedAt || existing.familyId !== family.id) {
          const created = await personRepository.create(personInput)
          personId = created.id
        } else {
          await personRepository.update(personId, personInput)
        }
      } else {
        const created = await personRepository.create(personInput)
        personId = created.id
      }

      savedByIndex[index] = {
        id: personId,
        familyRole: member.person.familyRole,
      }

      await personHealthService.replaceLinks(personId, member.health)
    }

    const savedMembers = input.members.map((_, index) => savedByIndex[index]!)
    const firstMemberId = savedMembers[0]?.id

    if (!firstMemberId) {
      throw new Error('validation.membersRequired')
    }

    // Create: first form member is head. Edit: only repair a missing head.
    if (isCreate) {
      family = (await familyRepository.update(family.id, {
        headPersonId: firstMemberId,
      }))!
    } else if (!family.headPersonId) {
      family = (await familyRepository.update(family.id, {
        headPersonId: pickHeadPersonId(savedMembers, firstMemberId),
      }))!
    }

    return family
  },
}

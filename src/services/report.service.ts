import { CHILD_MAX_AGE, ELDERLY_MIN_AGE } from '@/constants/demographics'
import { ageFromBirthDate } from '@/features/families/schemas/household.schema'
import {
  computeAgeBands,
  isWomanHeadedHousehold,
  type FamilyReportContext,
} from '@/features/reports/lib/family-column-catalog'
import { campService } from '@/services/camp.service'
import { familyService } from '@/services/family.service'
import { cityService, governorateService, specialConditionService } from '@/services/lookup.service'
import { personHealthService } from '@/services/person-health.service'
import { personService } from '@/services/person.service'
import { sectionService } from '@/services/section.service'
import type {
  Camp,
  City,
  Family,
  Governorate,
  Person,
  Section,
  SpecialCondition,
} from '@/types/entities'

function groupPeopleByFamilyId(people: Person[]) {
  const map = new Map<string, Person[]>()
  for (const person of people) {
    const list = map.get(person.familyId) ?? []
    list.push(person)
    map.set(person.familyId, list)
  }
  return map
}

type Lookups = {
  sectionById: Map<string, Section>
  campById: Map<string, Camp>
  governorateById: Map<string, Governorate>
  cityById: Map<string, City>
  diseasePersonIds: Set<string>
  disabilityPersonIds: Set<string>
  injuryPersonIds: Set<string>
}

function toContext(
  family: Family,
  members: Person[],
  lookups: Lookups,
): FamilyReportContext {
  const living = members.filter((person) => !person.isDeceased)
  const head =
    (family.headPersonId
      ? living.find((person) => person.id === family.headPersonId)
      : undefined) ??
    living[0] ??
    null
  const wives = living.filter(
    (person) =>
      person.familyRole === 'WIFE' && (!head || person.id !== head.id),
  )
  const wife = wives[0] ?? null
  const secondWife = wives[1] ?? null

  const section = lookups.sectionById.get(family.sectionId) ?? null
  const camp = section ? (lookups.campById.get(section.campId) ?? null) : null
  const governorate = family.originalGovernorateId
    ? (lookups.governorateById.get(family.originalGovernorateId) ?? null)
    : null
  const city = family.originalCityId
    ? (lookups.cityById.get(family.originalCityId) ?? null)
    : null

  const disabilityMembers = living.filter((person) =>
    lookups.disabilityPersonIds.has(person.id),
  )
  const chronicDiseaseMembers = living.filter((person) =>
    lookups.diseasePersonIds.has(person.id),
  )
  const pregnantOrBreastfeedingMembers = living.filter(
    (person) => person.isPregnant || person.isBreastfeeding,
  )
  const childMembers = living.filter((person) => {
    const age = ageFromBirthDate(person.birthDate ?? undefined)
    return age != null && age <= CHILD_MAX_AGE
  })
  const elderlyMembers = living.filter((person) => {
    const age = ageFromBirthDate(person.birthDate ?? undefined)
    return age != null && age >= ELDERLY_MIN_AGE
  })
  const injuryCount = living.filter((person) =>
    lookups.injuryPersonIds.has(person.id),
  ).length
  const disabilityCount = disabilityMembers.length
  const chronicDiseaseCount = chronicDiseaseMembers.length
  const hasDisability = disabilityCount > 0
  const hasChronicDisease = chronicDiseaseCount > 0
  const hasPregnantOrBreastfeeding = pregnantOrBreastfeedingMembers.length > 0
  const isWomanHeaded = isWomanHeadedHousehold(head, living)
  const womanHeadedMembers = isWomanHeaded
    ? head
      ? [head]
      : living.filter((person) => person.gender === 'FEMALE')
    : []

  const ageBands = computeAgeBands(living)
  const maleCount = living.filter((person) => person.gender === 'MALE').length
  const femaleCount = living.filter(
    (person) => person.gender === 'FEMALE',
  ).length
  const childrenCount =
    ageBands['0_2'].male +
    ageBands['0_2'].female +
    ageBands['3_5'].male +
    ageBands['3_5'].female +
    ageBands['6_18'].male +
    ageBands['6_18'].female
  const elderlyCount = ageBands['60_plus'].male + ageBands['60_plus'].female

  return {
    family,
    members: living,
    head,
    wife,
    secondWife,
    section,
    camp,
    governorate,
    cityName: city?.name ?? '',
    familySize: living.length,
    maleCount,
    femaleCount,
    childrenCount,
    hasChildren: childMembers.length > 0,
    elderlyCount,
    hasElderly: elderlyMembers.length > 0,
    ageBands,
    hasDisability,
    hasChronicDisease,
    chronicDiseaseCount,
    disabilityCount,
    injuryCount,
    hasPregnantOrBreastfeeding,
    isWomanHeaded,
    disabilityMembers,
    chronicDiseaseMembers,
    pregnantOrBreastfeedingMembers,
    childMembers,
    elderlyMembers,
    womanHeadedMembers,
    rowIndex: 0,
  }
}

function injuryConditionIds(conditions: SpecialCondition[]): Set<string> {
  return new Set(
    conditions
      .filter((row) => row.name.includes('إصاب'))
      .map((row) => row.id),
  )
}

async function loadLookups(): Promise<Lookups> {
  const [
    sections,
    camps,
    governorates,
    cities,
    diseases,
    disabilities,
    specialConditions,
    specialConditionLinks,
  ] = await Promise.all([
    sectionService.list(),
    campService.list(),
    governorateService.list(),
    cityService.list(),
    personHealthService.listAllDiseases(),
    personHealthService.listAllDisabilities(),
    specialConditionService.list(),
    personHealthService.listAllSpecialConditions(),
  ])

  const injuryIds = injuryConditionIds(specialConditions)
  const injuryPersonIds = new Set(
    specialConditionLinks
      .filter((row) => injuryIds.has(row.specialConditionId))
      .map((row) => row.personId),
  )

  return {
    sectionById: new Map(sections.map((section) => [section.id, section])),
    campById: new Map(camps.map((camp) => [camp.id, camp])),
    governorateById: new Map(
      governorates.map((governorate) => [governorate.id, governorate]),
    ),
    cityById: new Map(cities.map((city) => [city.id, city])),
    diseasePersonIds: new Set(diseases.map((row) => row.personId)),
    disabilityPersonIds: new Set(disabilities.map((row) => row.personId)),
    injuryPersonIds,
  }
}

/**
 * Loads local Dexie data and builds denormalized family report contexts.
 */
export const reportService = {
  /** Active families only (operational UI, reports, aid picker). */
  async buildFamilyContexts(): Promise<FamilyReportContext[]> {
    const [families, people, lookups] = await Promise.all([
      familyService.list(),
      personService.list(),
      loadLookups(),
    ])

    const peopleByFamily = groupPeopleByFamilyId(people)

    return families.map((family) =>
      toContext(family, peopleByFamily.get(family.id) ?? [], lookups),
    )
  },

  /** Single family by id, including archived (for archive details / aid labels). */
  async buildFamilyContextById(
    familyId: string,
  ): Promise<FamilyReportContext | null> {
    const family = await familyService.getById(familyId)
    if (!family) return null

    const [members, lookups] = await Promise.all([
      personService.listByFamily(familyId),
      loadLookups(),
    ])

    return toContext(family, members, lookups)
  },
}

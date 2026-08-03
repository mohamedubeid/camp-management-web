import {
  computeAgeBands,
  isWomanHeadedHousehold,
  type FamilyReportContext,
} from '@/features/reports/lib/family-column-catalog'
import { campService } from '@/services/camp.service'
import { familyService } from '@/services/family.service'
import { cityService, governorateService } from '@/services/lookup.service'
import { personHealthService } from '@/services/person-health.service'
import { personService } from '@/services/person.service'
import { sectionService } from '@/services/section.service'

function groupPeopleByFamilyId(
  people: Awaited<ReturnType<typeof personService.list>>,
) {
  const map = new Map<string, typeof people>()
  for (const person of people) {
    const list = map.get(person.familyId) ?? []
    list.push(person)
    map.set(person.familyId, list)
  }
  return map
}

/**
 * Loads local Dexie data and builds denormalized family report contexts.
 */
export const reportService = {
  async buildFamilyContexts(): Promise<FamilyReportContext[]> {
    const [
      families,
      people,
      sections,
      camps,
      governorates,
      cities,
      diseases,
      disabilities,
    ] = await Promise.all([
      familyService.list(),
      personService.list(),
      sectionService.list(),
      campService.list(),
      governorateService.list(),
      cityService.list(),
      personHealthService.listAllDiseases(),
      personHealthService.listAllDisabilities(),
    ])

    const peopleByFamily = groupPeopleByFamilyId(people)
    const sectionById = new Map(sections.map((section) => [section.id, section]))
    const campById = new Map(camps.map((camp) => [camp.id, camp]))
    const governorateById = new Map(
      governorates.map((governorate) => [governorate.id, governorate]),
    )
    const cityById = new Map(cities.map((city) => [city.id, city]))

    const diseasePersonIds = new Set(diseases.map((row) => row.personId))
    const disabilityPersonIds = new Set(
      disabilities.map((row) => row.personId),
    )

    return families.map((family) => {
      const members = peopleByFamily.get(family.id) ?? []
      const living = members.filter((person) => !person.isDeceased)
      const head =
        (family.headPersonId
          ? living.find((person) => person.id === family.headPersonId)
          : undefined) ??
        living[0] ??
        null
      const wives = living.filter(
        (person) =>
          person.familyRole === 'WIFE' &&
          (!head || person.id !== head.id),
      )
      const wife = wives[0] ?? null
      const secondWife = wives[1] ?? null

      const section = sectionById.get(family.sectionId) ?? null
      const camp = section ? (campById.get(section.campId) ?? null) : null
      const governorate = family.originalGovernorateId
        ? (governorateById.get(family.originalGovernorateId) ?? null)
        : null
      const city = family.originalCityId
        ? (cityById.get(family.originalCityId) ?? null)
        : null

      const hasDisability = living.some((person) =>
        disabilityPersonIds.has(person.id),
      )
      const hasChronicDisease = living.some((person) =>
        diseasePersonIds.has(person.id),
      )
      const hasPregnantOrBreastfeeding = living.some(
        (person) => person.isPregnant || person.isBreastfeeding,
      )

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
      const elderlyCount =
        ageBands['60_plus'].male + ageBands['60_plus'].female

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
        elderlyCount,
        hasElderly: elderlyCount > 0,
        ageBands,
        hasDisability,
        hasChronicDisease,
        hasPregnantOrBreastfeeding,
        isWomanHeaded: isWomanHeadedHousehold(head, living),
        rowIndex: 0,
      }
    })
  },
}

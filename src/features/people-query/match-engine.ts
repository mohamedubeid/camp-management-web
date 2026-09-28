import {
  ageFromBirthDate,
  ageInMonthsFromBirthDate,
} from '@/features/families/schemas/household.schema'
import type {
  OrphanStatusFilter,
  PersonFiltersState,
} from '@/features/people-query/types'
import type { Person } from '@/types/entities'

/** Matches dashboard orphan definition: under 18 years. */
export const ORPHAN_MAX_AGE = 17

export type PersonFilterContext = {
  person: Person
  name: string
  isHead: boolean
  campId: string | null
  sectionId: string | null
  age: number | null
  /** Living non-deceased husband in the same household. */
  hasLivingFather: boolean
  /** Living non-deceased wife in the same household. */
  hasLivingMother: boolean
  diseaseIds: string[]
  disabilityIds: string[]
  conditionIds: string[]
}

export function matchesOrphanStatus(
  age: number | null,
  hasLivingFather: boolean,
  hasLivingMother: boolean,
  filter: OrphanStatusFilter,
): boolean {
  if (!filter) return true
  if (age == null || age > ORPHAN_MAX_AGE) return false

  switch (filter) {
    case 'no_father':
      // Paternal orphan: father absent, mother present
      return !hasLivingFather && hasLivingMother
    case 'no_mother':
      // Maternal orphan: mother absent, father present
      return hasLivingFather && !hasLivingMother
    case 'no_parents':
      // Both parents absent
      return !hasLivingFather && !hasLivingMother
    default:
      return true
  }
}

function includesText(value: string | null | undefined, query: string) {
  if (!query.trim()) return true
  return (value ?? '').toLowerCase().includes(query.trim().toLowerCase())
}

function matchesYesNo(
  actual: boolean,
  filter: '' | 'yes' | 'no',
): boolean {
  if (filter === 'yes') return actual
  if (filter === 'no') return !actual
  return true
}

function parseAgeBound(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const value = Number(trimmed)
  return Number.isFinite(value) ? value : null
}

export function matchesPersonFilters(
  ctx: PersonFilterContext,
  filters: PersonFiltersState,
): boolean {
  if (filters.campId && ctx.campId !== filters.campId) return false
  if (filters.sectionId && ctx.sectionId !== filters.sectionId) return false
  if (filters.familyRole && ctx.person.familyRole !== filters.familyRole) {
    return false
  }
  if (!matchesYesNo(ctx.isHead, filters.isHead)) return false
  if (filters.gender && ctx.person.gender !== filters.gender) return false
  if (
    filters.maritalStatus &&
    ctx.person.maritalStatus !== filters.maritalStatus
  ) {
    return false
  }
  if (!includesText(ctx.name, filters.name)) return false
  if (!includesText(ctx.person.nationalId, filters.nationalId)) return false
  if (!includesText(ctx.person.occupation, filters.occupation)) return false

  const minAge = parseAgeBound(filters.minAge)
  const maxAge = parseAgeBound(filters.maxAge)
  const age =
    ctx.age ?? ageFromBirthDate(ctx.person.birthDate ?? undefined)
  if (minAge != null) {
    if (age == null || age < minAge) return false
  }
  if (maxAge != null) {
    if (age == null || age > maxAge) return false
  }

  const minAgeMonths = parseAgeBound(filters.minAgeMonths)
  const maxAgeMonths = parseAgeBound(filters.maxAgeMonths)
  if (minAgeMonths != null || maxAgeMonths != null) {
    const months = ageInMonthsFromBirthDate(ctx.person.birthDate ?? undefined)
    if (months == null) return false
    if (minAgeMonths != null && months < minAgeMonths) return false
    if (maxAgeMonths != null && months > maxAgeMonths) return false
  }

  if (
    !matchesOrphanStatus(
      age,
      ctx.hasLivingFather,
      ctx.hasLivingMother,
      filters.orphanStatus,
    )
  ) {
    return false
  }

  if (!matchesYesNo(ctx.person.student, filters.student)) return false
  if (!matchesYesNo(ctx.person.isPregnant, filters.isPregnant)) return false
  if (!matchesYesNo(ctx.person.isBreastfeeding, filters.isBreastfeeding)) {
    return false
  }
  if (!matchesYesNo(ctx.person.isDeceased, filters.isDeceased)) return false

  const hasDiseases = ctx.diseaseIds.length > 0
  const hasDisabilities = ctx.disabilityIds.length > 0
  const hasConditions = ctx.conditionIds.length > 0

  if (!matchesYesNo(hasDiseases, filters.hasDiseases)) return false
  if (!matchesYesNo(hasDisabilities, filters.hasDisabilities)) return false
  if (!matchesYesNo(hasConditions, filters.hasSpecialConditions)) return false

  if (
    filters.diseaseIds.length > 0 &&
    !filters.diseaseIds.some((id) => ctx.diseaseIds.includes(id))
  ) {
    return false
  }
  if (
    filters.disabilityTypeIds.length > 0 &&
    !filters.disabilityTypeIds.some((id) => ctx.disabilityIds.includes(id))
  ) {
    return false
  }
  if (
    filters.specialConditionId &&
    !ctx.conditionIds.includes(filters.specialConditionId)
  ) {
    return false
  }

  return true
}

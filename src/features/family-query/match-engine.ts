import type { FamilyReportContext } from '@/features/reports/lib/family-column-catalog'
import {
  ageMonthsRangeFromFilters,
  ageRangeFromFilters,
  matchingMembersForFilters,
  membersInAgeMonthsRange,
  membersInAgeRange,
  personSearchText,
} from '@/features/family-query/matching-members'
import type { FamilyFilter } from '@/features/family-query/types'

function includesText(value: string | null | undefined, query: string) {
  if (!query.trim()) return true
  return (value ?? '').toLowerCase().includes(query.trim().toLowerCase())
}

function headDisplayName(ctx: FamilyReportContext): string {
  if (!ctx.head) return ''
  return [
    ctx.head.firstName,
    ctx.head.fatherName,
    ctx.head.grandfatherName,
    ctx.head.lastName,
  ]
    .filter(Boolean)
    .join(' ')
}

export function matchesFamilyFilters(
  ctx: FamilyReportContext,
  filters: FamilyFilter[],
): boolean {
  const matchingMembers = matchingMembersForFilters(ctx, filters)
  const ageRange = ageRangeFromFilters(filters)
  const ageMonthsRange = ageMonthsRangeFromFilters(filters)

  for (const filter of filters) {
    switch (filter.field) {
      case 'campId':
        if (filter.value && ctx.camp?.id !== filter.value) return false
        break
      case 'sectionId':
        if (filter.value && ctx.family.sectionId !== filter.value) return false
        break
      case 'governorateId':
        if (
          filter.value &&
          ctx.family.originalGovernorateId !== filter.value
        ) {
          return false
        }
        break
      case 'cityId':
        if (filter.value && ctx.family.originalCityId !== filter.value) {
          return false
        }
        break
      case 'gender':
        if (filter.value && ctx.head?.gender !== filter.value) return false
        break
      case 'maritalStatus':
        if (filter.value && ctx.head?.maritalStatus !== filter.value) {
          return false
        }
        break
      case 'hasDisability':
        if (filter.value != null && ctx.hasDisability !== filter.value) {
          return false
        }
        break
      case 'hasChronicDisease':
        if (filter.value != null && ctx.hasChronicDisease !== filter.value) {
          return false
        }
        break
      case 'hasPregnantOrBreastfeeding':
        if (
          filter.value != null &&
          ctx.hasPregnantOrBreastfeeding !== filter.value
        ) {
          return false
        }
        break
      case 'isWomanHeaded':
        if (filter.value != null && ctx.isWomanHeaded !== filter.value) {
          return false
        }
        break
      case 'hasElderly':
        if (filter.value != null && ctx.hasElderly !== filter.value) {
          return false
        }
        break
      case 'hasChildren':
        if (filter.value != null && ctx.hasChildren !== filter.value) {
          return false
        }
        break
      case 'minFamilySize':
        if (filter.value != null && ctx.familySize < filter.value) return false
        break
      case 'maxFamilySize':
        if (filter.value != null && ctx.familySize > filter.value) return false
        break
      case 'minChildren':
        if (filter.value != null && ctx.childrenCount < filter.value) {
          return false
        }
        break
      case 'minMales':
        if (filter.value != null && ctx.maleCount < filter.value) return false
        break
      case 'minFemales':
        if (filter.value != null && ctx.femaleCount < filter.value) return false
        break
      case 'minAge':
      case 'maxAge':
      case 'minAgeMonths':
      case 'maxAgeMonths':
        // Applied once below after the loop via age / months ranges.
        break
      case 'headName': {
        const haystack = [
          headDisplayName(ctx),
          ...matchingMembers.map(personSearchText),
        ]
          .filter(Boolean)
          .join(' ')
        if (!includesText(haystack, filter.value)) return false
        break
      }
      case 'headNationalId': {
        const ids = [
          ctx.head?.nationalId,
          ...matchingMembers.map((person) => person.nationalId),
        ]
        if (!ids.some((id) => includesText(id, filter.value))) return false
        break
      }
    }
  }

  if (ageRange && membersInAgeRange(ctx, ageRange).length === 0) {
    return false
  }

  if (
    ageMonthsRange &&
    membersInAgeMonthsRange(ctx, ageMonthsRange).length === 0
  ) {
    return false
  }

  return true
}

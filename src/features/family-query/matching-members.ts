import { personFourPartName } from '@/features/reports/lib/family-column-catalog'
import type { FamilyReportContext } from '@/features/reports/lib/family-column-catalog'
import type { FamilyFilter, FamilyFiltersState } from '@/features/family-query/types'
import type { Person } from '@/types/entities'

export type MemberCriterionField =
  | 'hasDisability'
  | 'hasChronicDisease'
  | 'hasPregnantOrBreastfeeding'
  | 'isWomanHeaded'
  | 'hasElderly'

export const MEMBER_CRITERION_FIELDS = [
  'hasDisability',
  'hasChronicDisease',
  'hasPregnantOrBreastfeeding',
  'isWomanHeaded',
  'hasElderly',
] as const satisfies readonly MemberCriterionField[]

export const MEMBER_CRITERION_LABEL_KEYS: Record<
  MemberCriterionField,
  string
> = {
  hasDisability: 'aid.columns.disabilityMembers',
  hasChronicDisease: 'aid.columns.chronicDiseaseMembers',
  hasPregnantOrBreastfeeding: 'aid.columns.pregnantOrBreastfeedingMembers',
  isWomanHeaded: 'aid.columns.womanHeadedMembers',
  hasElderly: 'aid.columns.elderlyMembers',
}

export function membersForCriterion(
  ctx: FamilyReportContext,
  field: MemberCriterionField,
): Person[] {
  switch (field) {
    case 'hasDisability':
      return ctx.disabilityMembers
    case 'hasChronicDisease':
      return ctx.chronicDiseaseMembers
    case 'hasPregnantOrBreastfeeding':
      return ctx.pregnantOrBreastfeedingMembers
    case 'isWomanHeaded':
      return ctx.womanHeadedMembers
    case 'hasElderly':
      return ctx.elderlyMembers
  }
}

export function personSearchText(person: Person): string {
  return [
    person.firstName,
    person.fatherName,
    person.grandfatherName,
    person.lastName,
    person.nationalId,
  ]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' ')
}

export function formatMemberNames(members: Person[]): string {
  return members.map(personFourPartName).filter(Boolean).join('، ')
}

export function activeYesMemberCriteriaFromFilters(
  filters: FamilyFilter[],
): MemberCriterionField[] {
  return filters
    .filter(
      (filter): filter is FamilyFilter & { field: MemberCriterionField } =>
        (MEMBER_CRITERION_FIELDS as readonly string[]).includes(filter.field) &&
        'value' in filter &&
        filter.value === true,
    )
    .map((filter) => filter.field)
}

export function activeYesMemberCriteriaFromState(
  state: FamilyFiltersState,
): MemberCriterionField[] {
  return MEMBER_CRITERION_FIELDS.filter((field) => state[field] === 'yes')
}

export function matchingMembersForCriteria(
  ctx: FamilyReportContext,
  criteria: readonly MemberCriterionField[],
): Person[] {
  const seen = new Set<string>()
  const members: Person[] = []
  for (const field of criteria) {
    for (const person of membersForCriterion(ctx, field)) {
      if (seen.has(person.id)) continue
      seen.add(person.id)
      members.push(person)
    }
  }
  return members
}

export function matchingCriterionLines(
  ctx: FamilyReportContext,
  criteria: readonly MemberCriterionField[],
  t: (key: string) => string,
): { field: MemberCriterionField; label: string; names: string }[] {
  return criteria
    .map((field) => ({
      field,
      label: t(MEMBER_CRITERION_LABEL_KEYS[field]),
      names: formatMemberNames(membersForCriterion(ctx, field)),
    }))
    .filter((line) => line.names.length > 0)
}

export function allMatchingMemberSearchText(ctx: FamilyReportContext): string {
  return matchingMembersForCriteria(ctx, MEMBER_CRITERION_FIELDS)
    .map(personSearchText)
    .join(' ')
}

export type MatchingMemberNameFields = {
  disabilityNames: string
  chronicDiseaseNames: string
  pregnantOrBreastfeedingNames: string
  womanHeadedNames: string
  elderlyNames: string
}

export const MATCHING_MEMBER_NAME_COLUMNS: {
  id: keyof MatchingMemberNameFields
  field: MemberCriterionField
  labelKey: string
}[] = [
  {
    id: 'disabilityNames',
    field: 'hasDisability',
    labelKey: MEMBER_CRITERION_LABEL_KEYS.hasDisability,
  },
  {
    id: 'chronicDiseaseNames',
    field: 'hasChronicDisease',
    labelKey: MEMBER_CRITERION_LABEL_KEYS.hasChronicDisease,
  },
  {
    id: 'pregnantOrBreastfeedingNames',
    field: 'hasPregnantOrBreastfeeding',
    labelKey: MEMBER_CRITERION_LABEL_KEYS.hasPregnantOrBreastfeeding,
  },
  {
    id: 'womanHeadedNames',
    field: 'isWomanHeaded',
    labelKey: MEMBER_CRITERION_LABEL_KEYS.isWomanHeaded,
  },
  {
    id: 'elderlyNames',
    field: 'hasElderly',
    labelKey: MEMBER_CRITERION_LABEL_KEYS.hasElderly,
  },
]

export function matchingMemberNameFields(
  ctx: FamilyReportContext | undefined,
): MatchingMemberNameFields {
  return {
    disabilityNames: ctx ? formatMemberNames(ctx.disabilityMembers) : '',
    chronicDiseaseNames: ctx
      ? formatMemberNames(ctx.chronicDiseaseMembers)
      : '',
    pregnantOrBreastfeedingNames: ctx
      ? formatMemberNames(ctx.pregnantOrBreastfeedingMembers)
      : '',
    womanHeadedNames: ctx ? formatMemberNames(ctx.womanHeadedMembers) : '',
    elderlyNames: ctx ? formatMemberNames(ctx.elderlyMembers) : '',
  }
}

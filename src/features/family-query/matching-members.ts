import {
  ageFromBirthDate,
  ageInMonthsFromBirthDate,
  formatAgeFromBirthDate,
} from '@/features/families/schemas/household.schema'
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
  | 'hasChildren'

export const MEMBER_CRITERION_FIELDS = [
  'hasDisability',
  'hasChronicDisease',
  'hasPregnantOrBreastfeeding',
  'isWomanHeaded',
  'hasElderly',
  'hasChildren',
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
  hasChildren: 'aid.columns.childMembers',
}

export type AgeRange = {
  minAge: number | null
  maxAge: number | null
}

export type AgeMonthsRange = {
  minAgeMonths: number | null
  maxAgeMonths: number | null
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
    case 'hasChildren':
      return ctx.childMembers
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

export function formatMemberNamesWithAge(
  members: Person[],
  t: (key: string, options?: Record<string, unknown>) => string,
): string {
  return members
    .map((person) => {
      const name = personFourPartName(person)
      if (!name) return ''
      const age = formatAgeFromBirthDate(person.birthDate ?? undefined, t)
      return age ? `${name} (${age})` : name
    })
    .filter(Boolean)
    .join('، ')
}

export function ageRangeFromFilters(filters: FamilyFilter[]): AgeRange | null {
  let minAge: number | null = null
  let maxAge: number | null = null
  for (const filter of filters) {
    if (filter.field === 'minAge' && filter.value != null) minAge = filter.value
    if (filter.field === 'maxAge' && filter.value != null) maxAge = filter.value
  }
  if (minAge == null && maxAge == null) return null
  return { minAge, maxAge }
}

export function ageRangeFromState(state: FamilyFiltersState): AgeRange | null {
  const minRaw = state.minAge.trim()
  const maxRaw = state.maxAge.trim()
  const minAge = minRaw ? Number(minRaw) : null
  const maxAge = maxRaw ? Number(maxRaw) : null
  const hasMin = minAge != null && Number.isFinite(minAge)
  const hasMax = maxAge != null && Number.isFinite(maxAge)
  if (!hasMin && !hasMax) return null
  return {
    minAge: hasMin ? minAge : null,
    maxAge: hasMax ? maxAge : null,
  }
}

export function ageMonthsRangeFromFilters(
  filters: FamilyFilter[],
): AgeMonthsRange | null {
  let minAgeMonths: number | null = null
  let maxAgeMonths: number | null = null
  for (const filter of filters) {
    if (filter.field === 'minAgeMonths' && filter.value != null) {
      minAgeMonths = filter.value
    }
    if (filter.field === 'maxAgeMonths' && filter.value != null) {
      maxAgeMonths = filter.value
    }
  }
  if (minAgeMonths == null && maxAgeMonths == null) return null
  return { minAgeMonths, maxAgeMonths }
}

export function ageMonthsRangeFromState(
  state: FamilyFiltersState,
): AgeMonthsRange | null {
  const minRaw = state.minAgeMonths.trim()
  const maxRaw = state.maxAgeMonths.trim()
  const minAgeMonths = minRaw ? Number(minRaw) : null
  const maxAgeMonths = maxRaw ? Number(maxRaw) : null
  const hasMin = minAgeMonths != null && Number.isFinite(minAgeMonths)
  const hasMax = maxAgeMonths != null && Number.isFinite(maxAgeMonths)
  if (!hasMin && !hasMax) return null
  return {
    minAgeMonths: hasMin ? minAgeMonths : null,
    maxAgeMonths: hasMax ? maxAgeMonths : null,
  }
}

export function membersInAgeRange(
  ctx: FamilyReportContext,
  range: AgeRange,
): Person[] {
  return ctx.members.filter((person) => {
    const age = ageFromBirthDate(person.birthDate ?? undefined)
    if (age == null) return false
    if (range.minAge != null && age < range.minAge) return false
    if (range.maxAge != null && age > range.maxAge) return false
    return true
  })
}

export function membersInAgeMonthsRange(
  ctx: FamilyReportContext,
  range: AgeMonthsRange,
): Person[] {
  return ctx.members.filter((person) => {
    const months = ageInMonthsFromBirthDate(person.birthDate ?? undefined)
    if (months == null) return false
    if (range.minAgeMonths != null && months < range.minAgeMonths) return false
    if (range.maxAgeMonths != null && months > range.maxAgeMonths) return false
    return true
  })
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

export function memberNameSearchActiveFromState(
  state: FamilyFiltersState,
): boolean {
  return (
    activeYesMemberCriteriaFromState(state).length > 0 ||
    ageRangeFromState(state) != null ||
    ageMonthsRangeFromState(state) != null
  )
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

export function matchingMembersForFilters(
  ctx: FamilyReportContext,
  filters: FamilyFilter[],
): Person[] {
  const seen = new Set<string>()
  const members: Person[] = []

  for (const person of matchingMembersForCriteria(
    ctx,
    activeYesMemberCriteriaFromFilters(filters),
  )) {
    if (seen.has(person.id)) continue
    seen.add(person.id)
    members.push(person)
  }

  const range = ageRangeFromFilters(filters)
  if (range) {
    for (const person of membersInAgeRange(ctx, range)) {
      if (seen.has(person.id)) continue
      seen.add(person.id)
      members.push(person)
    }
  }

  const monthsRange = ageMonthsRangeFromFilters(filters)
  if (monthsRange) {
    for (const person of membersInAgeMonthsRange(ctx, monthsRange)) {
      if (seen.has(person.id)) continue
      seen.add(person.id)
      members.push(person)
    }
  }

  return members
}

function ageRangeLabel(
  range: AgeRange,
  t: (key: string, options?: Record<string, string | number>) => string,
): string {
  if (range.minAge != null && range.maxAge != null) {
    return t('aid.columns.ageRangeMembers', {
      range: `${range.minAge}–${range.maxAge}`,
    })
  }
  if (range.minAge != null) {
    return t('aid.columns.ageFromMembers', { age: range.minAge })
  }
  return t('aid.columns.ageToMembers', { age: range.maxAge ?? '' })
}

function ageMonthsRangeLabel(
  range: AgeMonthsRange,
  t: (key: string, options?: Record<string, string | number>) => string,
): string {
  if (range.minAgeMonths != null && range.maxAgeMonths != null) {
    return t('aid.columns.ageMonthsRangeMembers', {
      range: `${range.minAgeMonths}–${range.maxAgeMonths}`,
    })
  }
  if (range.minAgeMonths != null) {
    return t('aid.columns.ageMonthsFromMembers', {
      months: range.minAgeMonths,
    })
  }
  return t('aid.columns.ageMonthsToMembers', {
    months: range.maxAgeMonths ?? '',
  })
}

export function ageFiltersActiveFromState(state: FamilyFiltersState): boolean {
  return (
    ageRangeFromState(state) != null || ageMonthsRangeFromState(state) != null
  )
}

export function membersMatchingAgeFilters(
  ctx: FamilyReportContext,
  state: FamilyFiltersState,
): Person[] {
  const seen = new Set<string>()
  const members: Person[] = []
  const range = ageRangeFromState(state)
  if (range) {
    for (const person of membersInAgeRange(ctx, range)) {
      if (seen.has(person.id)) continue
      seen.add(person.id)
      members.push(person)
    }
  }
  const monthsRange = ageMonthsRangeFromState(state)
  if (monthsRange) {
    for (const person of membersInAgeMonthsRange(ctx, monthsRange)) {
      if (seen.has(person.id)) continue
      seen.add(person.id)
      members.push(person)
    }
  }
  return members
}

export function ageMatchColumnLabel(
  state: FamilyFiltersState,
  t: (key: string, options?: Record<string, string | number>) => string,
): string {
  const range = ageRangeFromState(state)
  const monthsRange = ageMonthsRangeFromState(state)
  if (range && monthsRange) {
    return `${ageRangeLabel(range, t)} / ${ageMonthsRangeLabel(monthsRange, t)}`
  }
  if (range) return ageRangeLabel(range, t)
  if (monthsRange) return ageMonthsRangeLabel(monthsRange, t)
  return t('aid.columns.ageMatchMembers')
}

export function formatAgeMatchedMembers(
  ctx: FamilyReportContext,
  state: FamilyFiltersState,
  t: (key: string, options?: Record<string, unknown>) => string,
): string {
  if (!ageFiltersActiveFromState(state)) return ''
  return formatMemberNamesWithAge(membersMatchingAgeFilters(ctx, state), t)
}

export function matchingCriterionLines(
  ctx: FamilyReportContext,
  criteria: readonly MemberCriterionField[],
  t: (key: string, options?: Record<string, string | number>) => string,
): { field: string; label: string; names: string }[] {
  return criteria
    .map((field) => ({
      field,
      label: t(MEMBER_CRITERION_LABEL_KEYS[field]),
      names: formatMemberNames(membersForCriterion(ctx, field)),
    }))
    .filter((line) => line.names.length > 0)
}

export function matchingFilterNameLines(
  ctx: FamilyReportContext,
  state: FamilyFiltersState,
  t: (key: string, options?: Record<string, unknown>) => string,
): { field: string; label: string; names: string }[] {
  const lines = matchingCriterionLines(
    ctx,
    activeYesMemberCriteriaFromState(state),
    t,
  )
  const range = ageRangeFromState(state)
  if (range) {
    const names = formatMemberNamesWithAge(
      membersInAgeRange(ctx, range),
      t,
    )
    if (names) {
      lines.push({
        field: 'ageRange',
        label: ageRangeLabel(range, t),
        names,
      })
    }
  }
  const monthsRange = ageMonthsRangeFromState(state)
  if (monthsRange) {
    const names = formatMemberNamesWithAge(
      membersInAgeMonthsRange(ctx, monthsRange),
      t,
    )
    if (names) {
      lines.push({
        field: 'ageMonthsRange',
        label: ageMonthsRangeLabel(monthsRange, t),
        names,
      })
    }
  }
  return lines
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
  childNames: string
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
  {
    id: 'childNames',
    field: 'hasChildren',
    labelKey: MEMBER_CRITERION_LABEL_KEYS.hasChildren,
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
    childNames: ctx ? formatMemberNames(ctx.childMembers) : '',
  }
}

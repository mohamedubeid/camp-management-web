import { ageFromBirthDate } from '@/features/families/schemas/household.schema'
import {
  personFourPartName,
  type FamilyReportContext,
} from '@/features/reports/lib/family-column-catalog'
import type { AidDistributionSummary } from '@/services/aid-distribution.service'
import type {
  Camp,
  DisabilityType,
  Disease,
  Section,
} from '@/types/entities'

export type ChartDatum = {
  key: string
  label: string
  value: number
}

export type ActivityItem = {
  id: string
  type:
    | 'family_added'
    | 'family_updated'
    | 'aid_created'
    | 'aid_received'
    | 'sync'
  title: string
  description?: string
  at: string
}

export type DashboardAgeBandKey =
  | '0_2'
  | '3_5'
  | '6_12'
  | '13_17'
  | '18_59'
  | '60_plus'

export type DashboardStats = {
  totalFamilies: number
  totalPeople: number
  totalSections: number
  totalAidDistributions: number
  males: number
  females: number
  children: number
  elderly: number
  pregnant: number
  breastfeeding: number
  singleFamilyProviders: number
  withDisability: number
  withChronicDisease: number
  campName: string | null
  campCount: number
  familiesBySection: ChartDatum[]
  genderDistribution: ChartDatum[]
  ageDistribution: ChartDatum[]
  commonDiseases: ChartDatum[]
  disabilities: ChartDatum[]
  originalGovernorates: ChartDatum[]
  aidProgress: ChartDatum[]
  monthlyRegistrations: ChartDatum[]
  insights: {
    mostPopulatedSection: { label: string; value: number } | null
    averageFamilySize: number
    largestFamily: number
    womanHeadedFamilies: number
    familiesWithDisability: number
    familiesNeedingMedical: number
    childrenUnder5: number
    orphans: number
    widows: number
  }
  activity: ActivityItem[]
  percentages: {
    males: number
    females: number
    children: number
    elderly: number
    pregnant: number
    breastfeeding: number
    singleFamilyProviders: number
    withDisability: number
    withChronicDisease: number
  }
}

function pct(part: number, whole: number): number {
  if (whole <= 0) return 0
  return Math.round((part / whole) * 1000) / 10
}

function dashboardAgeBand(age: number): DashboardAgeBandKey | null {
  if (age < 0) return null
  if (age <= 2) return '0_2'
  if (age <= 5) return '3_5'
  if (age <= 12) return '6_12'
  if (age <= 17) return '13_17'
  if (age <= 59) return '18_59'
  return '60_plus'
}

function monthKey(iso: string): string | null {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  return `${y}-${m}`
}

function formatMonthLabel(key: string, locale: string): string {
  const [y, m] = key.split('-').map(Number)
  if (!y || !m) return key
  return new Date(y, m - 1, 1).toLocaleDateString(locale, {
    month: 'short',
    year: 'numeric',
  })
}

function topN(map: Map<string, { label: string; value: number }>, n: number) {
  return [...map.values()]
    .sort((a, b) => b.value - a.value)
    .slice(0, n)
    .map((item) => ({
      key: item.label,
      label: item.label,
      value: item.value,
    }))
}

export type ComputeDashboardStatsInput = {
  contexts: FamilyReportContext[]
  sections: Section[]
  camps: Camp[]
  aidSummaries: AidDistributionSummary[]
  diseases: Disease[]
  disabilityTypes: DisabilityType[]
  diseaseIdsByPerson: Map<string, string[]>
  disabilityIdsByPerson: Map<string, string[]>
  pendingSyncCount: number
  lastSyncAt: string | null
  locale: string
  labels: {
    unknownSection: string
    unknownGovernorate: string
    male: string
    female: string
    ageBands: Record<DashboardAgeBandKey, string>
    aidReceived: string
    aidPending: string
    aidNotReceived: string
    activityFamilyAdded: string
    activityFamilyUpdated: string
    activityAidCreated: string
    activityAidReceived: string
    activitySync: string
    activitySyncPending: string
    unnamedFamily: string
  }
}

/**
 * Aggregates camp operational KPIs from local family/person/aid data.
 */
export function computeDashboardStats(
  input: ComputeDashboardStatsInput,
): DashboardStats {
  const {
    contexts,
    sections,
    camps,
    aidSummaries,
    diseases,
    disabilityTypes,
    diseaseIdsByPerson,
    disabilityIdsByPerson,
    pendingSyncCount,
    lastSyncAt,
    locale,
    labels,
  } = input

  const activeCamps = camps.filter((camp) => camp.isActive)
  const campName =
    activeCamps.length === 1
      ? activeCamps[0].name
      : camps.length === 1
        ? camps[0].name
        : null

  let males = 0
  let females = 0
  let children = 0
  let elderly = 0
  let pregnant = 0
  let breastfeeding = 0
  let singleFamilyProviders = 0
  let withDisability = 0
  let withChronicDisease = 0
  let childrenUnder5 = 0
  let orphans = 0
  let widows = 0
  let womanHeadedFamilies = 0
  let familiesWithDisability = 0
  let familiesNeedingMedical = 0
  let totalLiving = 0
  let largestFamily = 0

  const sectionCounts = new Map<string, { label: string; value: number }>()
  const governorateCounts = new Map<string, { label: string; value: number }>()
  const ageCounts: Record<DashboardAgeBandKey, number> = {
    '0_2': 0,
    '3_5': 0,
    '6_12': 0,
    '13_17': 0,
    '18_59': 0,
    '60_plus': 0,
  }
  const diseaseCounts = new Map<string, { label: string; value: number }>()
  const disabilityCounts = new Map<string, { label: string; value: number }>()
  const monthCounts = new Map<string, number>()

  const diseaseNameById = new Map(diseases.map((d) => [d.id, d.name]))
  const disabilityNameById = new Map(
    disabilityTypes.map((d) => [d.id, d.name]),
  )
  const sectionNameById = new Map(sections.map((s) => [s.id, s.name]))

  for (const ctx of contexts) {
    totalLiving += ctx.familySize
    if (ctx.familySize > largestFamily) largestFamily = ctx.familySize
    if (ctx.isWomanHeaded) womanHeadedFamilies += 1
    if (ctx.hasDisability) familiesWithDisability += 1
    if (ctx.hasChronicDisease || ctx.hasPregnantOrBreastfeeding) {
      familiesNeedingMedical += 1
    }

    const sectionLabel =
      ctx.section?.name ??
      sectionNameById.get(ctx.family.sectionId) ??
      labels.unknownSection
    const sectionEntry = sectionCounts.get(ctx.family.sectionId) ?? {
      label: sectionLabel,
      value: 0,
    }
    sectionEntry.value += 1
    sectionCounts.set(ctx.family.sectionId, sectionEntry)

    const govId = ctx.family.originalGovernorateId ?? '__unknown__'
    const govLabel = ctx.governorate?.name ?? labels.unknownGovernorate
    const govEntry = governorateCounts.get(govId) ?? {
      label: govLabel,
      value: 0,
    }
    govEntry.value += 1
    governorateCounts.set(govId, govEntry)

    const month = monthKey(ctx.family.createdAt)
    if (month) {
      monthCounts.set(month, (monthCounts.get(month) ?? 0) + 1)
    }

    const livingParents = ctx.members.filter(
      (person) =>
        !person.isDeceased &&
        (person.familyRole === 'HUSBAND' || person.familyRole === 'WIFE'),
    )

    for (const person of ctx.members) {
      if (person.isDeceased) continue

      if (person.gender === 'MALE') males += 1
      else if (person.gender === 'FEMALE') females += 1

      if (person.isPregnant) pregnant += 1
      if (person.isBreastfeeding) breastfeeding += 1
      if (person.familyRole === 'SINGLE_FAMILY_PROVIDER') {
        singleFamilyProviders += 1
      }
      if (person.maritalStatus === 'WIDOWED') widows += 1

      const diseaseIds = diseaseIdsByPerson.get(person.id)
      if (diseaseIds?.length) {
        withChronicDisease += 1
        for (const diseaseId of diseaseIds) {
          const name = diseaseNameById.get(diseaseId)
          if (!name) continue
          const entry = diseaseCounts.get(diseaseId) ?? {
            label: name,
            value: 0,
          }
          entry.value += 1
          diseaseCounts.set(diseaseId, entry)
        }
      }

      const disabilityIds = disabilityIdsByPerson.get(person.id)
      if (disabilityIds?.length) {
        withDisability += 1
        for (const disabilityId of disabilityIds) {
          const name = disabilityNameById.get(disabilityId)
          if (!name) continue
          const entry = disabilityCounts.get(disabilityId) ?? {
            label: name,
            value: 0,
          }
          entry.value += 1
          disabilityCounts.set(disabilityId, entry)
        }
      }

      const age = ageFromBirthDate(person.birthDate ?? undefined)
      if (age == null) continue

      if (age < 18) children += 1
      if (age >= 65) elderly += 1
      if (age < 5) childrenUnder5 += 1

      if (age < 18 && livingParents.length === 0) orphans += 1

      const band = dashboardAgeBand(age)
      if (band) ageCounts[band] += 1
    }
  }

  let aidReceived = 0
  let aidPending = 0
  let aidNotReceived = 0
  for (const summary of aidSummaries) {
    aidReceived += summary.receivedCount
    aidPending += summary.pendingCount
    aidNotReceived += Math.max(
      0,
      summary.familyCount - summary.receivedCount - summary.pendingCount,
    )
  }

  const now = new Date()
  const monthlyRegistrations: ChartDatum[] = []
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    monthlyRegistrations.push({
      key,
      label: formatMonthLabel(key, locale),
      value: monthCounts.get(key) ?? 0,
    })
  }

  const familiesBySection = [...sectionCounts.values()]
    .sort((a, b) => b.value - a.value)
    .map((item) => ({
      key: item.label,
      label: item.label,
      value: item.value,
    }))

  const mostPopulated = familiesBySection[0]
    ? { label: familiesBySection[0].label, value: familiesBySection[0].value }
    : null

  const activity: ActivityItem[] = []

  const recentFamilies = [...contexts]
    .sort((a, b) => b.family.createdAt.localeCompare(a.family.createdAt))
    .slice(0, 4)
  for (const ctx of recentFamilies) {
    const name = ctx.head
      ? personFourPartName(ctx.head)
      : labels.unnamedFamily
    activity.push({
      id: `family-add-${ctx.family.id}`,
      type: 'family_added',
      title: labels.activityFamilyAdded,
      description: name,
      at: ctx.family.createdAt,
    })
  }

  const updatedFamilies = [...contexts]
    .filter((ctx) => ctx.family.updatedAt !== ctx.family.createdAt)
    .sort((a, b) => b.family.updatedAt.localeCompare(a.family.updatedAt))
    .slice(0, 3)
  for (const ctx of updatedFamilies) {
    const name = ctx.head
      ? personFourPartName(ctx.head)
      : labels.unnamedFamily
    activity.push({
      id: `family-upd-${ctx.family.id}`,
      type: 'family_updated',
      title: labels.activityFamilyUpdated,
      description: name,
      at: ctx.family.updatedAt,
    })
  }

  for (const summary of [...aidSummaries]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 3)) {
    activity.push({
      id: `aid-create-${summary.id}`,
      type: 'aid_created',
      title: labels.activityAidCreated,
      description: summary.name,
      at: summary.createdAt,
    })
  }

  for (const summary of [...aidSummaries]
    .filter((s) => s.receivedCount > 0)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 3)) {
    activity.push({
      id: `aid-recv-${summary.id}`,
      type: 'aid_received',
      title: labels.activityAidReceived,
      description: summary.name,
      at: summary.updatedAt,
    })
  }

  if (lastSyncAt || pendingSyncCount > 0) {
    activity.push({
      id: 'sync-latest',
      type: 'sync',
      title: labels.activitySync,
      description:
        pendingSyncCount > 0
          ? labels.activitySyncPending
          : undefined,
      at: lastSyncAt ?? new Date().toISOString(),
    })
  }

  activity.sort((a, b) => b.at.localeCompare(a.at))

  const totalPeople = males + females

  return {
    totalFamilies: contexts.length,
    totalPeople,
    totalSections: sections.length,
    totalAidDistributions: aidSummaries.length,
    males,
    females,
    children,
    elderly,
    pregnant,
    breastfeeding,
    singleFamilyProviders,
    withDisability,
    withChronicDisease,
    campName,
    campCount: camps.length,
    familiesBySection,
    genderDistribution: [
      { key: 'male', label: labels.male, value: males },
      { key: 'female', label: labels.female, value: females },
    ],
    ageDistribution: (
      [
        '0_2',
        '3_5',
        '6_12',
        '13_17',
        '18_59',
        '60_plus',
      ] as DashboardAgeBandKey[]
    ).map((key) => ({
      key,
      label: labels.ageBands[key],
      value: ageCounts[key],
    })),
    commonDiseases: topN(diseaseCounts, 8),
    disabilities: topN(disabilityCounts, 8),
    originalGovernorates: topN(governorateCounts, 8),
    aidProgress: [
      { key: 'received', label: labels.aidReceived, value: aidReceived },
      { key: 'pending', label: labels.aidPending, value: aidPending },
      {
        key: 'not_received',
        label: labels.aidNotReceived,
        value: aidNotReceived,
      },
    ],
    monthlyRegistrations,
    insights: {
      mostPopulatedSection: mostPopulated,
      averageFamilySize:
        contexts.length > 0
          ? Math.round((totalLiving / contexts.length) * 10) / 10
          : 0,
      largestFamily,
      womanHeadedFamilies,
      familiesWithDisability,
      familiesNeedingMedical,
      childrenUnder5,
      orphans,
      widows,
    },
    activity: activity.slice(0, 10),
    percentages: {
      males: pct(males, totalPeople),
      females: pct(females, totalPeople),
      children: pct(children, totalPeople),
      elderly: pct(elderly, totalPeople),
      pregnant: pct(pregnant, females),
      breastfeeding: pct(breastfeeding, females),
      singleFamilyProviders: pct(singleFamilyProviders, contexts.length),
      withDisability: pct(withDisability, totalPeople),
      withChronicDisease: pct(withChronicDisease, totalPeople),
    },
  }
}

import { lazy, Suspense, useMemo, useState } from 'react'
import {
  Accessibility,
  Baby,
  ClipboardList,
  HandHelping,
  Heart,
  HeartPulse,
  Home,
  MapPin,
  Package,
  RefreshCw,
  Tent,
  UserPlus,
  Users,
  UserRound,
  Venus,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

import { useAppStore } from '@/app/store/app-store'
import { useAuthStore } from '@/app/store/auth-store'
import { EmptyState } from '@/components/common/EmptyState'
import { filterSelectClassName } from '@/components/forms/field-styles'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ROUTES } from '@/constants/routes'
import { ActivityTimeline } from '@/features/dashboard/components/ActivityTimeline'
import { DashboardSection } from '@/features/dashboard/components/DashboardSection'
import { DashboardWelcome } from '@/features/dashboard/components/DashboardWelcome'
import { InsightCard } from '@/features/dashboard/components/InsightCard'
import { QuickActionCard } from '@/features/dashboard/components/QuickActionCard'
import { StatisticCard } from '@/features/dashboard/components/StatisticCard'
import { computeDashboardStats } from '@/features/dashboard/lib/compute-dashboard-stats'
import { useAidDistributions } from '@/hooks/useAidDistributions'
import { useAllPersonHealthLinks } from '@/hooks/useAllPersonHealthLinks'
import { useCamps } from '@/hooks/useCamps'
import { useFamilyReportContexts } from '@/hooks/useFamilyReportContexts'
import {
  useDisabilityTypes,
  useDiseases,
} from '@/hooks/useLookups'
import { useSections } from '@/hooks/useSections'
import { cn } from '@/lib/utils'
import { syncEngine } from '@/sync'

const DashboardCharts = lazy(() =>
  import('@/features/dashboard/components/DashboardCharts').then((mod) => ({
    default: mod.DashboardCharts,
  })),
)

export function DashboardPage() {
  const { t, i18n } = useTranslation()
  const isOnline = useAppStore((state) => state.isOnline)
  const pendingSyncCount = useAppStore((state) => state.pendingSyncCount)
  const syncStatus = useAppStore((state) => state.syncStatus)
  const lastSyncError = useAppStore((state) => state.lastSyncError)
  const syncPausedForAuth = useAppStore((state) => state.syncPausedForAuth)
  const lastSyncAt = useAppStore((state) => state.lastSyncAt)
  const needsReauth = useAuthStore((state) => state.needsReauth)
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const hasToken = useAuthStore((state) => state.hasToken)

  const { contexts, isLoading: contextsLoading } = useFamilyReportContexts()
  const { sections, isLoading: sectionsLoading } = useSections()
  const [sectionId, setSectionId] = useState('')
  const { camps, isLoading: campsLoading } = useCamps()
  const { summaries: aidSummaries, isLoading: aidLoading } =
    useAidDistributions()
  const { diseases } = useDiseases()
  const { disabilityTypes } = useDisabilityTypes()
  const {
    diseaseIdsByPerson,
    disabilityIdsByPerson,
    isLoading: healthLoading,
  } = useAllPersonHealthLinks()

  const isLoading =
    contextsLoading ||
    sectionsLoading ||
    campsLoading ||
    aidLoading ||
    healthLoading

  const syncLabel =
    syncStatus === 'syncing'
      ? t('dashboard.statusSyncing')
      : syncStatus === 'error' || syncPausedForAuth
        ? t('dashboard.statusError')
        : pendingSyncCount > 0
          ? t('dashboard.pendingOps')
          : t('dashboard.statusIdle')

  const canSync =
    isOnline && isAuthenticated && hasToken && !needsReauth && !syncPausedForAuth

  const sectionOptions = useMemo(
    () =>
      [...sections].sort((a, b) =>
        a.name.localeCompare(b.name, i18n.language),
      ),
    [sections, i18n.language],
  )

  const statsLabels = useMemo(
    () => ({
      unknownSection: t('dashboard.unknownSection'),
      unknownGovernorate: t('dashboard.unknownGovernorate'),
      male: t('demographics.genders.male'),
      female: t('demographics.genders.female'),
      ageBands: {
        '0_2': t('dashboard.ageBands.0_2'),
        '3_5': t('dashboard.ageBands.3_5'),
        '6_12': t('dashboard.ageBands.6_12'),
        '13_17': t('dashboard.ageBands.13_17'),
        '18_59': t('dashboard.ageBands.18_59'),
        '60_plus': t('dashboard.ageBands.60_plus'),
      },
      aidReceived: t('aid.entryStatuses.RECEIVED'),
      aidPending: t('aid.entryStatuses.PENDING'),
      aidNotReceived: t('aid.entryStatuses.NOT_RECEIVED'),
      activityFamilyAdded: t('dashboard.activity.familyAdded'),
      activityFamilyUpdated: t('dashboard.activity.familyUpdated'),
      activityAidCreated: t('dashboard.activity.aidCreated'),
      activityAidReceived: t('dashboard.activity.aidReceived'),
      activitySync: t('dashboard.activity.sync'),
      activitySyncPending: t('dashboard.pendingChanges', {
        count: pendingSyncCount,
      }),
      unnamedFamily: t('dashboard.unnamedFamily'),
    }),
    [pendingSyncCount, t],
  )

  const stats = useMemo(
    () =>
      computeDashboardStats({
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
        locale: i18n.language,
        labels: statsLabels,
      }),
    [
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
      i18n.language,
      statsLabels,
    ],
  )

  const quickStats = useMemo(() => {
    if (!sectionId) return stats
    return computeDashboardStats({
      contexts: contexts.filter((ctx) => ctx.family.sectionId === sectionId),
      sections: sections.filter((section) => section.id === sectionId),
      camps,
      aidSummaries,
      diseases,
      disabilityTypes,
      diseaseIdsByPerson,
      disabilityIdsByPerson,
      pendingSyncCount,
      lastSyncAt,
      locale: i18n.language,
      labels: statsLabels,
    })
  }, [
    sectionId,
    stats,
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
    i18n.language,
    statsLabels,
  ])

  const isEmpty = !isLoading && stats.totalFamilies === 0

  return (
    <div className="space-y-8 text-start">
      <DashboardWelcome
        campName={stats.campName}
        campCount={stats.campCount}
        isOnline={isOnline}
        pendingSyncCount={pendingSyncCount}
        syncLabel={syncLabel}
      />

      {syncPausedForAuth || lastSyncError ? (
        <div
          className={cn(
            'rounded-xl border px-4 py-3 text-sm',
            syncPausedForAuth
              ? 'border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200'
              : 'border-destructive/30 bg-destructive/10 text-destructive',
          )}
        >
          {syncPausedForAuth
            ? t('dashboard.syncPaused')
            : t('dashboard.lastSyncNote', { note: lastSyncError })}
        </div>
      ) : null}

      {isEmpty ? (
        <EmptyState
          icon={Tent}
          title={t('dashboard.emptyTitle')}
          description={t('dashboard.emptyHint')}
          action={
            <Button asChild type="button">
              <Link to={ROUTES.familyNew}>
                <Home data-icon="inline-start" />
                {t('dashboard.actions.newFamily')}
              </Link>
            </Button>
          }
        />
      ) : (
        <>
          <DashboardSection
            title={t('dashboard.sections.quickStats')}
            description={t('dashboard.sections.quickStatsHint')}
            action={
              <select
                className={cn(filterSelectClassName, 'min-w-44 max-w-56')}
                value={sectionId}
                aria-label={t('dashboard.filterSection')}
                onChange={(event) => setSectionId(event.target.value)}
              >
                <option value="">{t('families.allSections')}</option>
                {sectionOptions.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.name}
                  </option>
                ))}
              </select>
            }
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <StatisticCard
                title={t('dashboard.statFamilies')}
                value={quickStats.totalFamilies}
                icon={Home}
                description={t('dashboard.statFamiliesHint')}
                style={{ animationDelay: '40ms' }}
              />
              <StatisticCard
                title={t('dashboard.statPeople')}
                value={quickStats.totalPeople}
                icon={Users}
                description={t('dashboard.statPeopleHint')}
                iconClassName="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                style={{ animationDelay: '80ms' }}
              />
              <StatisticCard
                title={t('dashboard.statSections')}
                value={quickStats.totalSections}
                icon={MapPin}
                description={t('dashboard.statSectionsHint')}
                iconClassName="bg-sky-500/10 text-sky-700 dark:text-sky-300"
                style={{ animationDelay: '120ms' }}
              />
              <StatisticCard
                title={t('dashboard.statAid')}
                value={quickStats.totalAidDistributions}
                icon={Package}
                description={t('dashboard.statAidHint')}
                iconClassName="bg-amber-500/10 text-amber-800 dark:text-amber-300"
                style={{ animationDelay: '160ms' }}
              />
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <StatisticCard
                title={t('dashboard.statMales')}
                value={quickStats.males}
                icon={UserRound}
                percentage={quickStats.percentages.males}
                description={t('dashboard.ofPopulation')}
                iconClassName="bg-primary/10 text-primary"
                style={{ animationDelay: '200ms' }}
              />
              <StatisticCard
                title={t('dashboard.statFemales')}
                value={quickStats.females}
                icon={Venus}
                percentage={quickStats.percentages.females}
                description={t('dashboard.ofPopulation')}
                iconClassName="bg-rose-500/10 text-rose-700 dark:text-rose-300"
                style={{ animationDelay: '240ms' }}
              />
              <StatisticCard
                title={t('dashboard.statChildren')}
                value={quickStats.children}
                icon={Baby}
                percentage={quickStats.percentages.children}
                description={t('dashboard.statChildrenHint')}
                iconClassName="bg-sky-500/10 text-sky-700 dark:text-sky-300"
                style={{ animationDelay: '280ms' }}
              />
              <StatisticCard
                title={t('dashboard.statElderly')}
                value={quickStats.elderly}
                icon={Heart}
                percentage={quickStats.percentages.elderly}
                description={t('dashboard.statElderlyHint')}
                iconClassName="bg-violet-500/10 text-violet-700 dark:text-violet-300"
                style={{ animationDelay: '320ms' }}
              />
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <StatisticCard
                title={t('dashboard.statSingleFamilyProvider')}
                value={quickStats.singleFamilyProviders}
                icon={HandHelping}
                percentage={quickStats.percentages.singleFamilyProviders}
                description={t('dashboard.ofFamilies')}
                iconClassName="bg-cyan-500/10 text-cyan-700 dark:text-cyan-300"
                style={{ animationDelay: '340ms' }}
              />
              <StatisticCard
                title={t('dashboard.statPregnant')}
                value={quickStats.pregnant}
                icon={Baby}
                percentage={quickStats.percentages.pregnant}
                description={t('dashboard.ofFemales')}
                iconClassName="bg-rose-500/10 text-rose-700 dark:text-rose-300"
                style={{ animationDelay: '360ms' }}
              />
              <StatisticCard
                title={t('dashboard.statBreastfeeding')}
                value={quickStats.breastfeeding}
                icon={Heart}
                percentage={quickStats.percentages.breastfeeding}
                description={t('dashboard.ofFemales')}
                iconClassName="bg-pink-500/10 text-pink-700 dark:text-pink-300"
                style={{ animationDelay: '400ms' }}
              />
              <StatisticCard
                title={t('dashboard.statDisability')}
                value={quickStats.withDisability}
                icon={Accessibility}
                percentage={quickStats.percentages.withDisability}
                description={t('dashboard.ofPopulation')}
                iconClassName="bg-amber-500/10 text-amber-800 dark:text-amber-300"
                style={{ animationDelay: '440ms' }}
              />
              <StatisticCard
                title={t('dashboard.statChronic')}
                value={quickStats.withChronicDisease}
                icon={HeartPulse}
                percentage={quickStats.percentages.withChronicDisease}
                description={t('dashboard.ofPopulation')}
                iconClassName="bg-red-500/10 text-red-700 dark:text-red-300"
                style={{ animationDelay: '480ms' }}
              />
            </div>
          </DashboardSection>

          <DashboardSection
            title={t('dashboard.sections.charts')}
            description={t('dashboard.sections.chartsHint')}
          >
            <Suspense
              fallback={
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <Skeleton key={index} className="h-72 w-full rounded-xl" />
                  ))}
                </div>
              }
            >
              <DashboardCharts
                familiesBySection={stats.familiesBySection}
                genderDistribution={stats.genderDistribution}
                ageDistribution={stats.ageDistribution}
                commonDiseases={stats.commonDiseases}
                disabilities={stats.disabilities}
                originalGovernorates={stats.originalGovernorates}
                aidProgress={stats.aidProgress}
                monthlyRegistrations={stats.monthlyRegistrations}
              />
            </Suspense>
          </DashboardSection>

          <DashboardSection
            title={t('dashboard.sections.insights')}
            description={t('dashboard.sections.insightsHint')}
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <InsightCard
                title={t('dashboard.insights.mostPopulated')}
                value={
                  stats.insights.mostPopulatedSection
                    ? stats.insights.mostPopulatedSection.label
                    : '—'
                }
                description={
                  stats.insights.mostPopulatedSection
                    ? t('dashboard.insights.familiesCount', {
                        count: stats.insights.mostPopulatedSection.value,
                      })
                    : t('dashboard.insights.noData')
                }
                icon={MapPin}
              />
              <InsightCard
                title={t('dashboard.insights.avgFamilySize')}
                value={stats.insights.averageFamilySize.toLocaleString(
                  i18n.language,
                  { maximumFractionDigits: 1 },
                )}
                description={t('dashboard.insights.avgFamilySizeHint')}
                icon={Users}
                iconClassName="bg-primary/10 text-primary"
              />
              <InsightCard
                title={t('dashboard.insights.largestFamily')}
                value={stats.insights.largestFamily}
                description={t('dashboard.insights.largestFamilyHint')}
                icon={Home}
                iconClassName="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
              />
              <InsightCard
                title={t('dashboard.insights.womanHeaded')}
                value={stats.insights.womanHeadedFamilies}
                description={t('dashboard.insights.womanHeadedHint')}
                icon={Venus}
                iconClassName="bg-rose-500/10 text-rose-700 dark:text-rose-300"
              />
              <InsightCard
                title={t('dashboard.insights.familiesDisability')}
                value={stats.insights.familiesWithDisability}
                description={t('dashboard.insights.familiesDisabilityHint')}
                icon={Accessibility}
                iconClassName="bg-amber-500/10 text-amber-800 dark:text-amber-300"
              />
              <InsightCard
                title={t('dashboard.insights.medicalNeed')}
                value={stats.insights.familiesNeedingMedical}
                description={t('dashboard.insights.medicalNeedHint')}
                icon={HeartPulse}
                iconClassName="bg-red-500/10 text-red-700 dark:text-red-300"
              />
              <InsightCard
                title={t('dashboard.insights.childrenUnder5')}
                value={stats.insights.childrenUnder5}
                description={t('dashboard.insights.childrenUnder5Hint')}
                icon={Baby}
                iconClassName="bg-sky-500/10 text-sky-700 dark:text-sky-300"
              />
              <InsightCard
                title={t('dashboard.insights.orphans')}
                value={stats.insights.orphans}
                description={t('dashboard.insights.orphansHint')}
                icon={Heart}
                iconClassName="bg-violet-500/10 text-violet-700 dark:text-violet-300"
              />
              <InsightCard
                title={t('dashboard.insights.widows')}
                value={stats.insights.widows}
                description={t('dashboard.insights.widowsHint')}
                icon={UserRound}
                iconClassName="bg-muted text-muted-foreground"
              />
            </div>
          </DashboardSection>

          <div className="grid gap-6 lg:grid-cols-5">
            <DashboardSection
              title={t('dashboard.sections.activity')}
              description={t('dashboard.sections.activityHint')}
              className="lg:col-span-3"
            >
              <ActivityTimeline items={stats.activity} />
            </DashboardSection>

            <DashboardSection
              title={t('dashboard.sections.actions')}
              description={t('dashboard.sections.actionsHint')}
              className="lg:col-span-2"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
                <QuickActionCard
                  title={t('dashboard.actions.newFamily')}
                  description={t('dashboard.actions.newFamilyHint')}
                  icon={Home}
                  to={ROUTES.familyNew}
                />
                <QuickActionCard
                  title={t('dashboard.actions.registerPerson')}
                  description={t('dashboard.actions.registerPersonHint')}
                  icon={UserPlus}
                  to={ROUTES.people}
                  iconClassName="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                />
                <QuickActionCard
                  title={t('dashboard.actions.createAid')}
                  description={t('dashboard.actions.createAidHint')}
                  icon={Package}
                  to={ROUTES.aidNew}
                  iconClassName="bg-amber-500/10 text-amber-800 dark:text-amber-300"
                />
                <QuickActionCard
                  title={t('dashboard.actions.generateReport')}
                  description={t('dashboard.actions.generateReportHint')}
                  icon={ClipboardList}
                  to={ROUTES.reports}
                  iconClassName="bg-sky-500/10 text-sky-700 dark:text-sky-300"
                />
                <QuickActionCard
                  title={t('dashboard.actions.synchronize')}
                  description={
                    canSync
                      ? t('dashboard.actions.synchronizeHint')
                      : t('header.syncOffline')
                  }
                  icon={RefreshCw}
                  onClick={() => void syncEngine.run({ reason: 'manual' })}
                  disabled={!canSync}
                  iconClassName="bg-muted text-muted-foreground"
                />
              </div>
            </DashboardSection>
          </div>
        </>
      )}
    </div>
  )
}

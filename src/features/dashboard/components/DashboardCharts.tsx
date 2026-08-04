import { memo, useId, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  Activity,
  BarChart3,
  HeartPulse,
  MapPin,
  Package,
  Accessibility,
  UsersRound,
} from 'lucide-react'

import { ChartCard } from '@/features/dashboard/components/ChartCard'
import type { ChartDatum } from '@/features/dashboard/lib/compute-dashboard-stats'

const CHART_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
]

const GENDER_COLORS = ['var(--chart-1)', 'var(--chart-2)']
const AID_COLORS = [
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--destructive)',
]

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: Array<{ value?: number; name?: string; color?: string }>
  label?: string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-md">
      {label ? (
        <p className="mb-1 font-medium text-foreground">{label}</p>
      ) : null}
      {payload.map((entry, index) => (
        <p key={index} className="text-muted-foreground">
          <span
            className="me-1.5 inline-block size-2 rounded-full"
            style={{ background: entry.color }}
          />
          {entry.name}:{' '}
          <span className="font-medium text-foreground tabular-nums">
            {Number(entry.value ?? 0).toLocaleString()}
          </span>
        </p>
      ))}
    </div>
  )
}

function hasValues(data: ChartDatum[]): boolean {
  return data.some((item) => item.value > 0)
}

interface DashboardChartsProps {
  familiesBySection: ChartDatum[]
  genderDistribution: ChartDatum[]
  ageDistribution: ChartDatum[]
  commonDiseases: ChartDatum[]
  disabilities: ChartDatum[]
  originalGovernorates: ChartDatum[]
  aidProgress: ChartDatum[]
  monthlyRegistrations: ChartDatum[]
}

export const DashboardCharts = memo(function DashboardCharts({
  familiesBySection,
  genderDistribution,
  ageDistribution,
  commonDiseases,
  disabilities,
  originalGovernorates,
  aidProgress,
  monthlyRegistrations,
}: DashboardChartsProps) {
  const { t } = useTranslation()
  const uid = useId()

  const sectionData = useMemo(
    () => familiesBySection.slice(0, 10),
    [familiesBySection],
  )
  const diseaseData = useMemo(
    () => [...commonDiseases].reverse(),
    [commonDiseases],
  )
  const govData = useMemo(
    () => originalGovernorates.slice(0, 8),
    [originalGovernorates],
  )

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-2">
      <ChartCard
        title={t('dashboard.charts.familiesBySection')}
        description={t('dashboard.charts.familiesBySectionHint')}
        icon={BarChart3}
        empty={!hasValues(sectionData)}
        emptyTitle={t('dashboard.charts.emptyTitle')}
        emptyDescription={t('dashboard.charts.emptyHint')}
      >
        <ResponsiveContainer width="100%" height="100%" minHeight={220}>
          <BarChart data={sectionData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11 }}
              className="fill-muted-foreground"
              interval={0}
              angle={sectionData.length > 5 ? -25 : 0}
              textAnchor={sectionData.length > 5 ? 'end' : 'middle'}
              height={sectionData.length > 5 ? 60 : 30}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11 }}
              className="fill-muted-foreground"
              width={36}
            />
            <Tooltip content={<ChartTooltip />} />
            <Bar
              dataKey="value"
              name={t('dashboard.statFamilies')}
              fill="var(--chart-1)"
              radius={[6, 6, 0, 0]}
              maxBarSize={48}
              isAnimationActive
            />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title={t('dashboard.charts.gender')}
        description={t('dashboard.charts.genderHint')}
        icon={UsersRound}
        empty={!hasValues(genderDistribution)}
        emptyTitle={t('dashboard.charts.emptyTitle')}
        emptyDescription={t('dashboard.charts.emptyHint')}
      >
        <ResponsiveContainer width="100%" height="100%" minHeight={220}>
          <PieChart>
            <Pie
              data={genderDistribution}
              dataKey="value"
              nameKey="label"
              innerRadius="55%"
              outerRadius="80%"
              paddingAngle={2}
              strokeWidth={0}
              isAnimationActive
            >
              {genderDistribution.map((_, index) => (
                <Cell
                  key={index}
                  fill={GENDER_COLORS[index % GENDER_COLORS.length]}
                />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
            <Legend
              verticalAlign="bottom"
              height={28}
              formatter={(value) => (
                <span className="text-xs text-muted-foreground">{value}</span>
              )}
            />
          </PieChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title={t('dashboard.charts.age')}
        description={t('dashboard.charts.ageHint')}
        icon={Activity}
        empty={!hasValues(ageDistribution)}
        emptyTitle={t('dashboard.charts.emptyTitle')}
        emptyDescription={t('dashboard.charts.emptyHint')}
      >
        <ResponsiveContainer width="100%" height="100%" minHeight={220}>
          <BarChart data={ageDistribution} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11 }}
              className="fill-muted-foreground"
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11 }}
              className="fill-muted-foreground"
              width={36}
            />
            <Tooltip content={<ChartTooltip />} />
            <Bar
              dataKey="value"
              name={t('dashboard.statPeople')}
              fill="var(--chart-4)"
              radius={[6, 6, 0, 0]}
              maxBarSize={40}
              isAnimationActive
            />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title={t('dashboard.charts.diseases')}
        description={t('dashboard.charts.diseasesHint')}
        icon={HeartPulse}
        empty={!hasValues(diseaseData)}
        emptyTitle={t('dashboard.charts.emptyTitle')}
        emptyDescription={t('dashboard.charts.emptyDiseases')}
      >
        <ResponsiveContainer width="100%" height="100%" minHeight={220}>
          <BarChart
            data={diseaseData}
            layout="vertical"
            margin={{ top: 8, right: 16, left: 8, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" className="stroke-border" horizontal={false} />
            <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
            <YAxis
              type="category"
              dataKey="label"
              width={110}
              tick={{ fontSize: 11 }}
              className="fill-muted-foreground"
            />
            <Tooltip content={<ChartTooltip />} />
            <Bar
              dataKey="value"
              name={t('dashboard.statChronic')}
              fill="var(--chart-3)"
              radius={[0, 6, 6, 0]}
              maxBarSize={22}
              isAnimationActive
            />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title={t('dashboard.charts.disabilities')}
        description={t('dashboard.charts.disabilitiesHint')}
        icon={Accessibility}
        empty={!hasValues(disabilities)}
        emptyTitle={t('dashboard.charts.emptyTitle')}
        emptyDescription={t('dashboard.charts.emptyDisabilities')}
      >
        <ResponsiveContainer width="100%" height="100%" minHeight={220}>
          <PieChart>
            <Pie
              data={disabilities}
              dataKey="value"
              nameKey="label"
              innerRadius="50%"
              outerRadius="78%"
              paddingAngle={2}
              strokeWidth={0}
              isAnimationActive
            >
              {disabilities.map((_, index) => (
                <Cell
                  key={index}
                  fill={CHART_COLORS[index % CHART_COLORS.length]}
                />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
            <Legend
              verticalAlign="bottom"
              wrapperStyle={{ fontSize: 11 }}
              formatter={(value) => (
                <span className="text-xs text-muted-foreground">{value}</span>
              )}
            />
          </PieChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title={t('dashboard.charts.governorates')}
        description={t('dashboard.charts.governoratesHint')}
        icon={MapPin}
        empty={!hasValues(govData)}
        emptyTitle={t('dashboard.charts.emptyTitle')}
        emptyDescription={t('dashboard.charts.emptyGovernorates')}
      >
        <ResponsiveContainer width="100%" height="100%" minHeight={220}>
          <BarChart data={govData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11 }}
              className="fill-muted-foreground"
              interval={0}
              angle={govData.length > 4 ? -20 : 0}
              textAnchor={govData.length > 4 ? 'end' : 'middle'}
              height={govData.length > 4 ? 56 : 30}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11 }}
              className="fill-muted-foreground"
              width={36}
            />
            <Tooltip content={<ChartTooltip />} />
            <Bar
              dataKey="value"
              name={t('dashboard.statFamilies')}
              fill="var(--chart-5)"
              radius={[6, 6, 0, 0]}
              maxBarSize={48}
              isAnimationActive
            />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title={t('dashboard.charts.aidProgress')}
        description={t('dashboard.charts.aidProgressHint')}
        icon={Package}
        empty={!hasValues(aidProgress)}
        emptyTitle={t('dashboard.charts.emptyTitle')}
        emptyDescription={t('dashboard.charts.emptyAid')}
      >
        <ResponsiveContainer width="100%" height="100%" minHeight={220}>
          <PieChart>
            <Pie
              data={aidProgress}
              dataKey="value"
              nameKey="label"
              innerRadius="55%"
              outerRadius="80%"
              paddingAngle={2}
              strokeWidth={0}
              isAnimationActive
            >
              {aidProgress.map((_, index) => (
                <Cell
                  key={index}
                  fill={AID_COLORS[index % AID_COLORS.length]}
                />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
            <Legend
              verticalAlign="bottom"
              height={28}
              formatter={(value) => (
                <span className="text-xs text-muted-foreground">{value}</span>
              )}
            />
          </PieChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title={t('dashboard.charts.monthly')}
        description={t('dashboard.charts.monthlyHint')}
        icon={Activity}
        empty={!hasValues(monthlyRegistrations)}
        emptyTitle={t('dashboard.charts.emptyTitle')}
        emptyDescription={t('dashboard.charts.emptyMonthly')}
        className="lg:col-span-2"
      >
        <ResponsiveContainer width="100%" height="100%" minHeight={220}>
          <AreaChart
            data={monthlyRegistrations}
            margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id={`${uid}-fill`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.35} />
                <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11 }}
              className="fill-muted-foreground"
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11 }}
              className="fill-muted-foreground"
              width={36}
            />
            <Tooltip content={<ChartTooltip />} />
            <Area
              type="monotone"
              dataKey="value"
              name={t('dashboard.statFamilies')}
              stroke="var(--chart-1)"
              fill={`url(#${uid}-fill)`}
              strokeWidth={2}
              isAnimationActive
            />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  )
})

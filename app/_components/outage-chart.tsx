import {
  ChartCard,
  DailyChart,
  DailyChartSkeleton,
} from "@/app/dashboard/analytics/_components/charts"
import { ApiError } from "@/components/shared/api-error"
import { LoadingArea } from "@/components/shared/loading-area"
import { authFetch } from "@/lib/auth-fetch"
import { dhakaDayOf, shiftDay } from "@/lib/dhaka"
import type { EmployeeRole, Outage, OutageAnalytics } from "@/lib/types"

// Two weeks, today included
const CHART_DAYS = 14

const CARDS: Record<EmployeeRole, { title: string; note: string; empty: string }> = {
  TECHNICIAN: {
    title: "Outages you fixed",
    note: "Per day, over the last two weeks",
    empty: "You haven't restored an outage in the last two weeks.",
  },
  ZONE_MANAGER: {
    title: "Outages in your zone",
    note: "Confirmed per day, over the last two weeks",
    empty: "No outages were confirmed in the last two weeks.",
  },
  ADMIN: {
    title: "Outages across the company",
    note: "Confirmed per day, over the last two weeks",
    empty: "No outages were confirmed in the last two weeks.",
  },
}

/*
A technician's own repairs by the day the power came back, counted from their list, as the analytics
are only for Zone Managers and admins. The API's largest page holds far more than two weeks' work
*/
const fixedPerDay = async (from: string) => {
  const result = await authFetch<Outage[]>("/outages/assigned?status=RESTORED&limit=50")

  if (!result.success) {
    return result
  }

  const days = result.data.map(({ restoredAt }) => restoredAt && dhakaDayOf(restoredAt))

  return {
    success: true as const,
    data: Array.from({ length: CHART_DAYS }, (_, index) => {
      const date = shiftDay(from, index)

      return { date, outages: days.filter((day) => day === date).length }
    }),
  }
}

// The API answers for the viewer: a Zone Manager's own zone, or the whole company for an admin
const confirmedPerDay = async (from: string, to: string) => {
  const result = await authFetch<OutageAnalytics>(`/analytics/outages?from=${from}&to=${to}`)

  return result.success ? { success: true as const, data: result.data.daily } : result
}

// Under an employee's hero: their last two weeks, a column per day. Per-user, so inside <Suspense>
export async function OutageChart({ role }: { role: EmployeeRole }) {
  const today = dhakaDayOf(new Date())
  const from = shiftDay(today, 1 - CHART_DAYS)
  const result = await (role === "TECHNICIAN" ? fixedPerDay(from) : confirmedPerDay(from, today))

  if (!result.success) {
    return <ApiError error={result} />
  }

  const { title, note, empty } = CARDS[role]

  return (
    <ChartCard title={title} note={note}>
      <DailyChart days={result.data} empty={empty} />
    </ChartCard>
  )
}

export function OutageChartSkeleton({ role }: { role: EmployeeRole }) {
  const { title, note } = CARDS[role]

  return (
    <LoadingArea>
      <ChartCard title={title} note={note}>
        <DailyChartSkeleton />
      </ChartCard>
    </LoadingArea>
  )
}

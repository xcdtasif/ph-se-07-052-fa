import { Clock, UserCheck, Zap } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"

import { skeletonValues, StatCards, type Stat } from "@/app/dashboard/_components/stat-cards"
import { ApiError } from "@/components/shared/api-error"
import { LoadingArea } from "@/components/shared/loading-area"
import { outageStatusLabel } from "@/components/shared/outage-status-badge"
import { reportStatusLabel } from "@/components/shared/report-status-badge"
import { SkeletonText } from "@/components/shared/skeleton-text"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { authFetch } from "@/lib/auth-fetch"
import { analyticsHref, type AnalyticsFilters } from "@/lib/dashboard"
import { formatDate } from "@/lib/format"
import { CAUSE_LABELS } from "@/lib/outage-causes"
import {
  OUTAGE_CAUSES,
  OUTAGE_REPORT_STATUSES,
  OUTAGE_STATUSES,
  type OutageAnalytics as Analytics,
} from "@/lib/types"

import { BarList, BarListSkeleton, ChartCard, DailyChart, DailyChartSkeleton } from "./charts"

// "23 min", "2 h 53 min", "3 d 4 h"; N/A when no outage got that far
const formatMinutes = (minutes: number | null) => {
  if (minutes === null) {
    return "N/A"
  }

  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)
  const rest = minutes % 60

  if (days > 0) {
    return hours > 0 ? `${days} d ${hours} h` : `${days} d`
  }

  if (hours > 0) {
    return rest > 0 ? `${hours} h ${rest} min` : `${hours} h`
  }

  return `${rest} min`
}

type Key = "outages" | "assign" | "restore"

const STATS: Stat<Key>[] = [
  { key: "outages", label: "Outages", icon: Zap, note: "Confirmed on these days" },
  {
    key: "assign",
    label: "Time to assign",
    icon: UserCheck,
    note: "On average, from confirmed to a technician assigned",
  },
  {
    key: "restore",
    label: "Time to restore",
    icon: Clock,
    note: "On average, from confirmed to power back on",
  },
]

// The whole company's last card: a table with a row per zone
function ByZoneFrame({ children }: { children: ReactNode }) {
  return (
    <ChartCard title="By zone" note="Each zone's outages on these days" className="lg:col-span-2">
      <div className="overflow-x-auto">
        <Table className="[&_td]:px-3 [&_th]:px-3">
          <TableHeader className="[&_tr]:hover:bg-transparent">
            <TableRow>
              <TableHead>Zone</TableHead>
              <TableHead className="text-right">Outages</TableHead>
              <TableHead className="text-right">Active</TableHead>
              <TableHead className="text-right">Time to restore</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>{children}</TableBody>
        </Table>
      </div>
    </ChartCard>
  )
}

// Each zone side by side, for the whole company; a zone's name opens its own figures
function ByZone({
  zones,
  filters,
}: {
  zones: NonNullable<Analytics["byZone"]>
  filters: AnalyticsFilters
}) {
  return (
    <ByZoneFrame>
      {zones.map((zone) => (
        <TableRow key={zone.id}>
          <TableCell className="font-medium">
            <Link href={analyticsHref({ ...filters, zoneId: zone.id })} className="hover:underline">
              {zone.name}
            </Link>{" "}
            <span className="text-muted-foreground font-mono text-xs">{zone.code}</span>
          </TableCell>
          <TableCell className="text-right tabular-nums">{zone.outages}</TableCell>
          <TableCell className="text-right tabular-nums">{zone.active}</TableCell>
          <TableCell className="text-right tabular-nums">
            {formatMinutes(zone.avgRestorationMinutes)}
          </TableCell>
        </TableRow>
      ))}
    </ByZoneFrame>
  )
}

/*
One zone's outages over a range of Dhaka days, or the whole company's for an admin with no zone
picked. Uncached, so a change shows at once
*/
export async function OutageAnalytics({ filters }: { filters: AnalyticsFilters }) {
  const query = new URLSearchParams()

  for (const [key, value] of Object.entries(filters)) {
    if (value) {
      query.set(key, value)
    }
  }

  const result = await authFetch<Analytics>(`/analytics/outages?${query}`)

  if (!result.success) {
    return <ApiError error={result} />
  }

  const data = result.data
  const { outages } = data

  return (
    <div className="flex flex-col gap-6">
      <p className="text-muted-foreground">
        {data.zone ? `${data.zone.name} zone` : "The whole company"}, {formatDate(data.from)} to{" "}
        {formatDate(data.to)}
      </p>

      <StatCards
        stats={STATS.map((stat) =>
          stat.key === "outages"
            ? { ...stat, note: `${outages.active} active, ${outages.restored} restored` }
            : stat,
        )}
        values={{
          outages: outages.total,
          assign: formatMinutes(outages.avgAssignMinutes),
          restore: formatMinutes(outages.avgRestorationMinutes),
        }}
      />

      <ChartCard title="Outages per day" note="By the day each was confirmed">
        <DailyChart days={data.daily} />
      </ChartCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title="By status" note="Where each outage stands now">
          <BarList
            name="Outages"
            rows={OUTAGE_STATUSES.map((status) => ({
              key: status,
              label: outageStatusLabel(status),
              value: data.byStatus[status],
            }))}
          />
        </ChartCard>

        <ChartCard title="By cause" note="Restored outages, as the technician found them">
          <BarList
            name="Outages"
            rows={OUTAGE_CAUSES.map((cause) => ({
              key: cause,
              label: CAUSE_LABELS[cause],
              value: data.byCause[cause],
            }))}
          />
        </ChartCard>

        <ChartCard title="Outage reports" note="Made on these days, by where each stands now">
          <BarList
            name="Reports"
            rows={OUTAGE_REPORT_STATUSES.map((status) => ({
              key: status,
              label: reportStatusLabel(status),
              value: data.reports[status],
            }))}
          />
        </ChartCard>

        <ChartCard
          title="Areas off longest"
          note="Time without power; an outage still active counts until now"
        >
          {data.topAreas.length === 0 ? (
            <p className="text-muted-foreground py-6 text-center text-sm">
              No area lost power on these days.
            </p>
          ) : (
            <BarList
              name="Without power"
              rows={data.topAreas.map((area) => ({
                key: area.id,
                label: area.name,
                value: area.minutesOff,
                display: formatMinutes(area.minutesOff),
              }))}
            />
          )}
        </ChartCard>

        {data.byZone && <ByZone zones={data.byZone} filters={filters} />}
      </div>
    </div>
  )
}

/*
The same cards with their figures and bars still loading; `byZone` adds the whole company's table
*/
export function OutageAnalyticsSkeleton({ byZone = false }: { byZone?: boolean }) {
  return (
    <LoadingArea className="flex flex-col gap-6">
      <SkeletonText className="w-72 max-w-full" />
      <StatCards stats={STATS} values={skeletonValues(STATS)} />
      <ChartCard title="Outages per day" note="By the day each was confirmed">
        <DailyChartSkeleton />
      </ChartCard>
      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title="By status" note="Where each outage stands now">
          <BarListSkeleton rows={OUTAGE_STATUSES.length} />
        </ChartCard>
        <ChartCard title="By cause" note="Restored outages, as the technician found them">
          <BarListSkeleton rows={OUTAGE_CAUSES.length} />
        </ChartCard>
        <ChartCard title="Outage reports" note="Made on these days, by where each stands now">
          <BarListSkeleton rows={OUTAGE_REPORT_STATUSES.length} />
        </ChartCard>
        <ChartCard
          title="Areas off longest"
          note="Time without power; an outage still active counts until now"
        >
          {/* The backend gives at most 10, which the whole company fills and one zone may not */}
          <BarListSkeleton rows={byZone ? 10 : 5} />
        </ChartCard>
        {byZone && (
          <ByZoneFrame>
            {[0, 1, 2].map((zone) => (
              <TableRow key={zone}>
                {["w-28", "ml-auto w-6", "ml-auto w-6", "ml-auto w-20"].map((width, column) => (
                  <TableCell key={column}>
                    <SkeletonText className={width} />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </ByZoneFrame>
        )}
      </div>
    </LoadingArea>
  )
}

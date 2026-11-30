import type { Metadata } from "next"
import { Suspense } from "react"
import { z } from "zod"

import { ApiError } from "@/components/shared/api-error"
import { Loader } from "@/components/shared/loader"
import { UrlFilters, type FilterDate, type FilterSelect } from "@/components/shared/url-filters"
import { getCurrentUser } from "@/lib/auth-fetch"
import { isAdmin, type AnalyticsFilters } from "@/lib/dashboard"
import { dhakaDayOf, shiftDay } from "@/lib/dhaka"
import { getZones } from "@/lib/grid"

import { OutageAnalytics } from "./_components/outage-analytics"

export const metadata: Metadata = {
  title: "Analytics",
}

// The backend's range: the last 30 days by default, at most 366
const DEFAULT_DAYS = 30
const MAX_DAYS = 366

const DATES: FilterDate[] = [
  { name: "from", label: "From" },
  { name: "to", label: "To" },
]

const daySchema = z.iso.date().optional().catch(undefined)
const idSchema = z.uuid().optional().catch(undefined)

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)

// The days the backend reads, worked out as it does: `to` is today and `from` 29 days before it unless given
const rangeOf = ({ from, to }: AnalyticsFilters) => {
  const end = to ?? dhakaDayOf(new Date())

  return { start: from ?? shiftDay(end, -(DEFAULT_DAYS - 1)), end }
}

// Whether the backend takes this range
const validRange = (filters: AnalyticsFilters) => {
  const { start, end } = rangeOf(filters)

  return end >= start && end <= shiftDay(start, MAX_DAYS - 1)
}

/*
Reads the session and the URL, so it renders at request time. An admin picks a zone or the whole
company; a Zone Manager always gets their own zone. Anyone else gets the backend's refusal
*/
async function AnalyticsView({
  searchParams,
}: Pick<PageProps<"/dashboard/analytics">, "searchParams">) {
  const [query, me] = await Promise.all([searchParams, getCurrentUser()])

  if (!me.success) {
    return <ApiError error={me} />
  }

  const admin = isAdmin(me.data)

  if (!admin && me.data.employee?.role !== "ZONE_MANAGER") {
    return (
      <ApiError
        error={{
          success: false,
          statusCode: 403,
          message: "You don't have permission to do this",
          errors: [],
        }}
      />
    )
  }

  const filters: AnalyticsFilters = {
    zoneId: admin ? idSchema.parse(first(query.zoneId)) : undefined,
    from: daySchema.parse(first(query.from)),
    to: daySchema.parse(first(query.to)),
  }

  // The From and To boxes show the range in use, the default one included, rather than blank
  const { start, end } = rangeOf(filters)
  let selects: FilterSelect[] = []

  if (admin) {
    const zones = await getZones()

    if (!zones.success) {
      return <ApiError error={zones} />
    }

    selects = [
      {
        name: "zoneId",
        label: "Zone",
        items: [
          { label: "The whole company", value: null },
          ...zones.data.map((zone) => ({ label: zone.name, value: zone.id })),
        ],
      },
    ]
  }

  return (
    <div className="flex flex-col gap-6">
      <UrlFilters
        path="/dashboard/analytics"
        listId="analytics"
        label="Pick the days"
        selects={selects}
        dates={DATES}
        values={filters}
        defaults={{ from: start, to: end }}
      />
      <div id="analytics">
        {validRange(filters) ? (
          <Suspense fallback={<Loader />}>
            <OutageAnalytics filters={filters} />
          </Suspense>
        ) : (
          <p className="text-muted-foreground empty-state text-center">
            Pick a To day on or after From, at most {MAX_DAYS} days in all. Without From, the range
            is the {DEFAULT_DAYS} days up to To; without To, it ends today.
          </p>
        )}
      </div>
    </div>
  )
}

/*
How outages were handled over a range of days: counts, times to assign and restore, each day's
outages, causes, reports and the areas off longest, and for the whole company each zone
*/
export default function AnalyticsPage({ searchParams }: PageProps<"/dashboard/analytics">) {
  return (
    <section className="flex flex-col gap-6">
      {/* The loader until the session says whose view it is: an admin also gets a zone picker */}
      <Suspense fallback={<Loader />}>
        <AnalyticsView searchParams={searchParams} />
      </Suspense>
    </section>
  )
}

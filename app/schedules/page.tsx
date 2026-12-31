import { CalendarClock } from "lucide-react"
import type { Metadata } from "next"
import { cacheLife } from "next/cache"
import { cookies } from "next/headers"
import { connection } from "next/server"
import { Suspense } from "react"
import { z } from "zod"

import { ApiError } from "@/components/shared/api-error"
import { ClippedWords } from "@/components/shared/clipped-words"
import { EmptyState } from "@/components/shared/empty-state"
import { LoadingArea } from "@/components/shared/loading-area"
import { PageHeader } from "@/components/shared/page-header"
import { SkeletonText } from "@/components/shared/skeleton-text"
import { SlotStatusBadge } from "@/components/shared/slot-status-badge"
import {
  SlotListSkeleton,
  SlotTimeline,
  SlotTimelineSkeleton,
  slotsTouching,
  slotTimes,
} from "@/components/shared/slot-timeline"
import { UrlFilters, UrlFiltersSkeleton } from "@/components/shared/url-filters"
import { apiFetch } from "@/lib/api"
import { tokenRole } from "@/lib/auth-cookies"
import { getCurrentUser } from "@/lib/auth-fetch"
import { dhakaDayOf, dhakaEndTimeOf, dhakaTimeOf, formatDay, shiftDay } from "@/lib/dhaka"
import { getAreas } from "@/lib/grid"
import type { Area, Schedule } from "@/lib/types"

import { RememberArea } from "./_components/remember-area"
import { SCHEDULE_AREA_COOKIE } from "./_lib/area-cookie"

export const metadata: Metadata = {
  title: "Schedules",
  description:
    "When your area will be without power over the next seven days: GridLine's load shedding schedule for every area, updated by its Zone Managers.",
}

// The backend's longest range, and how far ahead slots are planned
const WEEK_DAYS = 7

const idSchema = z.uuid().optional().catch(undefined)

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)

/*
One zone's slots on one Dhaka day, for the page with no area picked. Kept for seconds, like the
outage lists: the backend caches schedules and drops them on every change
*/
const getZoneDay = async (zoneId: string, day: string) => {
  "use cache"
  cacheLife("seconds")

  return apiFetch<Schedule>(`/schedules?zoneId=${zoneId}&from=${day}&to=${day}`)
}

type ZoneFeeders = { id: string; name: string; feeders: Area["feeder"][] }

// Each zone with its feeders, by name, from the areas (every feeder that supplies one)
const zonesOf = (areas: Area[]): ZoneFeeders[] => {
  const zones = new Map<string, ZoneFeeders>()

  for (const { feeder } of areas) {
    const zone = zones.get(feeder.zone.id) ?? { ...feeder.zone, feeders: [] }

    if (!zone.feeders.some(({ id }) => id === feeder.id)) {
      zone.feeders.push(feeder)
    }

    zones.set(zone.id, zone)
  }

  return [...zones.values()]
    .map((zone) => ({
      ...zone,
      feeders: zone.feeders.toSorted((a, b) => a.name.localeCompare(b.name)),
    }))
    .toSorted((a, b) => a.name.localeCompare(b.name))
}

const feederLabel = ({ name, code }: Area["feeder"]) => (
  <>
    {name} <span className="text-muted-foreground">({code})</span>
  </>
)

// The zones and feeders are known already; only their slots are on the way
function TodayByZoneSkeleton({ areas }: { areas: Area[] }) {
  const zones = zonesOf(areas)

  return (
    <LoadingArea className="flex flex-col gap-6">
      <SkeletonText className="w-44" />
      {zones.map((zone, index) => (
        <section key={zone.id} className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">{zone.name}</h3>
          <SlotTimelineSkeleton
            labels={zone.feeders.map((feeder) => ({ key: feeder.id, label: feederLabel(feeder) }))}
            legend={index === zones.length - 1}
          />
          <SlotListSkeleton />
        </section>
      ))}
    </LoadingArea>
  )
}

const ChooseArea = ({ zone }: { zone?: ZoneFeeders }) => (
  <EmptyState
    icon={CalendarClock}
    message={
      zone
        ? `Choose an area in ${zone.name} to see its load shedding for the next seven days.`
        : "Choose a zone and an area to see its load shedding for the next seven days."
    }
  />
)

// The week: a track per day from md, a day at a time on a phone
function AreaScheduleSkeleton() {
  return (
    <LoadingArea>
      <SlotTimelineSkeleton count={WEEK_DAYS} />
      <div className="flex flex-col gap-6 md:hidden">
        {Array.from({ length: WEEK_DAYS }, (_, day) => (
          <div key={day} className="flex flex-col gap-2">
            <SkeletonText className="w-36" />
            <SlotListSkeleton />
          </div>
        ))}
      </div>
    </LoadingArea>
  )
}

/*
With no area picked: today in every zone, a track per feeder from md and a row per slot on a
phone, so a visitor sees what's planned before picking their area
*/
async function TodayByZone({ areas }: { areas: Area[] }) {
  await connection()
  const today = dhakaDayOf(new Date())
  const zones = zonesOf(areas)
  const results = await Promise.all(zones.map(({ id }) => getZoneDay(id, today)))
  const failure = results.find((result) => !result.success)

  if (failure && !failure.success) {
    return <ApiError error={failure} />
  }

  return (
    <div className="flex flex-col gap-6">
      <h2 className="font-medium">
        Today <span className="text-muted-foreground font-normal">· {formatDay(today)}</span>
      </h2>
      {zones.map((zone, index) => {
        const result = results[index]
        const slots = result.success ? result.data.slots : []

        return (
          <section key={zone.id} aria-label={zone.name} className="flex flex-col gap-2">
            <h3 className="text-sm font-medium">{zone.name}</h3>
            <SlotTimeline
              className="hidden md:flex"
              legend={index === zones.length - 1}
              rows={zone.feeders.map((feeder) => ({
                key: feeder.id,
                label: feederLabel(feeder),
                day: today,
                slots: slots.filter((slot) => slot.feederId === feeder.id),
              }))}
            />
            {slots.length === 0 ? (
              <p className="text-muted-foreground bg-card rounded-xl border px-4 py-3 text-sm md:hidden">
                No load shedding planned.
              </p>
            ) : (
              <ul className="bg-card divide-y rounded-xl border md:hidden">
                {slots.map((slot) => (
                  <li
                    key={slot.id}
                    className="flex h-12 items-center justify-between gap-4 px-4 text-sm"
                  >
                    <span
                      className={`truncate tabular-nums ${slot.status === "CANCELLED" ? "text-muted-foreground line-through" : ""}`}
                    >
                      <ClippedWords text={slotTimes(slot)} after={`· ${slot.feeder.name}`} />
                    </span>
                    <SlotStatusBadge status={slot.status} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        )
      })}
    </div>
  )
}

// The week's days, each with its slots: the time, the next day when it runs past midnight, the status
async function AreaSchedule({ area }: { area: Area }) {
  // Today is read at request time, never baked into a prerender
  await connection()
  const today = dhakaDayOf(new Date())
  const result = await apiFetch<Schedule>(
    `/schedules?areaId=${area.id}&from=${today}&to=${shiftDay(today, WEEK_DAYS - 1)}`,
  )

  if (!result.success) {
    return <ApiError error={result} />
  }

  const days = Array.from({ length: WEEK_DAYS }, (_, index) => shiftDay(today, index))
  const dayLabel = (day: string) => (
    <>
      {formatDay(day)}
      {day === today && <span className="text-muted-foreground"> · Today</span>}
    </>
  )

  return (
    <>
      {/* From md: the week as seven tracks, a day each */}
      <SlotTimeline
        className="hidden md:flex"
        rows={days.map((day) => ({
          key: day,
          label: dayLabel(day),
          day,
          slots: slotsTouching(day, result.data.slots),
        }))}
      />
      {/* On a phone: a day at a time, a row per slot */}
      <div className="flex flex-col gap-6 md:hidden">
        {days.map((day) => {
          const slots = result.data.slots.filter((slot) => dhakaDayOf(slot.startsAt) === day)

          return (
            <section key={day} aria-label={formatDay(day)} className="flex flex-col gap-2">
              <h2 className="font-medium">{dayLabel(day)}</h2>
              {slots.length === 0 ? (
                <p className="text-muted-foreground bg-card rounded-xl border px-4 py-3 text-sm">
                  No load shedding planned.
                </p>
              ) : (
                <ul className="bg-card divide-y rounded-xl border">
                  {slots.map((slot) => (
                    <li
                      key={slot.id}
                      className="flex h-12 items-center justify-between gap-4 px-4 text-sm"
                    >
                      <span
                        className={`tabular-nums ${slot.status === "CANCELLED" ? "text-muted-foreground line-through" : ""}`}
                      >
                        {dhakaTimeOf(slot.startsAt)} to {dhakaEndTimeOf(slot.startsAt, slot.endsAt)}
                        {dhakaDayOf(slot.endsAt) !== day && (
                          <span className="text-muted-foreground"> (+1 day)</span>
                        )}
                      </span>
                      <SlotStatusBadge status={slot.status} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )
        })}
      </div>
    </>
  )
}

/*
Reads the URL, the cookie and the session, so it renders at request time. A zone, then an area in
it: from the URL, else the last area picked here (the cookie), else a customer's own area
*/
async function ScheduleView({ searchParams }: Pick<PageProps<"/schedules">, "searchParams">) {
  const [query, areas, me, cookieStore] = await Promise.all([
    searchParams,
    getAreas(),
    getCurrentUser(),
    cookies(),
  ])

  if (!areas.success) {
    return <ApiError error={areas} />
  }

  const zones = zonesOf(areas.data)
  const picked = idSchema.parse(first(query.areaId))
  const pickedZone = zones.find(({ id }) => id === idSchema.parse(first(query.zoneId)))
  const remembered = idSchema.parse(cookieStore.get(SCHEDULE_AREA_COOKIE)?.value)
  const own = me.success ? me.data.customer?.areaId : undefined

  /*
  With a zone picked, only an area of that zone picked in the URL shows (so "Choose an area" stays
  on the zone); otherwise the remembered area, then a customer's own. A remembered area deleted
  since falls through
  */
  const area = (pickedZone ? [picked] : [picked, remembered, own])
    .map((id) => areas.data.find((candidate) => candidate.id === id))
    .find((candidate) => candidate && (!pickedZone || candidate.feeder.zone.id === pickedZone.id))
  const zone = pickedZone ?? zones.find(({ id }) => id === area?.feeder.zone.id)
  const zoneAreas = areas.data
    .filter(({ feeder }) => feeder.zone.id === zone?.id)
    .toSorted((a, b) => a.name.localeCompare(b.name))
  const shownAreas = zone ? zoneAreas : areas.data

  return (
    <div className="flex flex-col gap-6">
      <UrlFilters
        path="/schedules"
        listId="schedule"
        label="Choose your area"
        selects={[
          {
            name: "zoneId",
            label: "Zone",
            /*
            "Choose a zone" only before one is shown: with no zone in the URL, the page opens the
            remembered area again, so picking it would bounce back
            */
            items: [
              ...(zone ? [] : [{ label: "Choose a zone", value: null }]),
              ...zones.map(({ id, name }) => ({ label: name, value: id })),
            ],
            resets: ["areaId"],
          },
          {
            name: "areaId",
            label: "Area",
            items: [
              { label: zone ? "Choose an area" : "Choose a zone first", value: null },
              ...zoneAreas.map(({ id, name }) => ({ label: name, value: id })),
            ],
            disabled: !zone,
          },
        ]}
        values={{ zoneId: zone?.id, areaId: area?.id }}
      />
      <div id="schedule" className="flex flex-col gap-6">
        {area ? (
          <>
            {picked && <RememberArea areaId={area.id} />}
            <Suspense key={area.id} fallback={<AreaScheduleSkeleton />}>
              <AreaSchedule area={area} />
            </Suspense>
          </>
        ) : (
          <>
            <ChooseArea zone={zone} />
            {/* Today in the zone picked, or in every zone */}
            <Suspense key={zone?.id} fallback={<TodayByZoneSkeleton areas={shownAreas} />}>
              <TodayByZone areas={shownAreas} />
            </Suspense>
          </>
        )}
      </div>
    </div>
  )
}

/*
Shows the right skeleton while the view loads: a week when an area is picked or remembered, or for a
customer, who has their own; else today by zone. All read from the request, before the API answers.
A customer with no connection yet is the one it gets wrong
*/
async function ScheduleShape({ searchParams }: Pick<PageProps<"/schedules">, "searchParams">) {
  const [query, areas, cookieStore] = await Promise.all([searchParams, getAreas(), cookies()])
  const token = cookieStore.get("accessToken")?.value
  const zoneId = idSchema.parse(first(query.zoneId))
  const ownArea = Boolean(token) && !tokenRole(token ?? "")
  const week =
    idSchema.parse(first(query.areaId)) ??
    (!zoneId && (cookieStore.has(SCHEDULE_AREA_COOKIE) || ownArea))
  const all = areas.success ? areas.data : []
  const zone = zonesOf(all).find(({ id }) => id === zoneId)

  return (
    <Suspense
      fallback={
        <LoadingArea className="flex flex-col gap-6">
          <UrlFiltersSkeleton selects={2} search={false} />
          {week ? (
            <AreaScheduleSkeleton />
          ) : (
            <>
              <ChooseArea zone={zone} />
              <TodayByZoneSkeleton
                areas={zone ? all.filter(({ feeder }) => feeder.zone.id === zone.id) : all}
              />
            </>
          )}
        </LoadingArea>
      }
    >
      <ScheduleView searchParams={searchParams} />
    </Suspense>
  )
}

/*
Public: an area's planned power cuts for the week ahead, as seven tracks from md and a day at a
time on a phone; with no area picked, today in the zone picked or in every zone. Cancelled slots stay listed, struck
through, so someone who saw the forecast knows the power stays on
*/
export default function SchedulesPage({ searchParams }: PageProps<"/schedules">) {
  return (
    <section className="flex flex-col gap-6">
      <PageHeader title="Schedules" />
      <Suspense
        fallback={
          <div className="flex flex-col gap-6" aria-hidden="true">
            <UrlFiltersSkeleton selects={2} search={false} />
            {/* What's below comes with the request; this keeps the footer from showing and moving */}
            <div className="min-h-dvh" />
          </div>
        }
      >
        <ScheduleShape searchParams={searchParams} />
      </Suspense>
    </section>
  )
}

import Link from "next/link"
import { connection } from "next/server"
import type { ReactNode } from "react"

import { ApiError } from "@/components/shared/api-error"
import { LoadingArea } from "@/components/shared/loading-area"
import { SkeletonText } from "@/components/shared/skeleton-text"
import {
  blocksOn,
  HourAxis,
  SlotLegend,
  type TimelineSlot,
  TRACK,
} from "@/components/shared/slot-timeline"
import { dhakaDayOf, formatDay } from "@/lib/dhaka"
import { getAreas } from "@/lib/grid"
import { getZoneDay, zonesOf } from "@/lib/schedules"
import { cn } from "@/lib/utils"

import { DayClock } from "./day-clock"

// Zone names sit beside their tracks from sm, over them on a phone
const NAMED_ROW = "grid gap-x-4 gap-y-1 sm:grid-cols-[8rem_1fr] sm:items-center"
const PAST_NAMES = "sm:ml-36"

// A cancelled slot leaves the power on, so today's tracks leave it out
const planned = (slots: TimelineSlot[]) => slots.filter(({ status }) => status !== "CANCELLED")

// The panel under the hero: its heading and what the colours mean, over the day's tracks
function TodayFrame({ date, children }: { date: ReactNode; children: ReactNode }) {
  return (
    <section
      aria-labelledby="today-heading"
      className="bg-card flex flex-col gap-4 rounded-xl border p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 id="today-heading" className="flex flex-wrap items-center gap-x-2 font-medium">
          Load shedding today
          <span className="text-muted-foreground font-normal">{date}</span>
        </h2>
        <SlotLegend statuses={["TENTATIVE", "CONFIRMED"]} />
      </div>
      {children}
    </section>
  )
}

/*
A day's track with a lane for each feeder, the hours gone by faded and a line at the current time.
Read as one image: its label lists the slots
*/
function DayTrack({
  day,
  name,
  lanes,
  timesAfter,
  className,
}: {
  day: string
  name: string
  lanes: { key: string; slots: TimelineSlot[] }[]
  // Writes the times inside blocks starting after this, where they fit: clear of the line and the fade
  timesAfter?: Date
  className?: string
}) {
  const rows = lanes.map(({ key, slots }) => ({ key, blocks: blocksOn(day, planned(slots)) }))
  const labels = rows.flatMap(({ blocks }) => blocks.map(({ label }) => label))

  return (
    <div
      role="img"
      aria-label={`${name}: ${labels.length > 0 ? labels.join("; ") : "no load shedding today"}`}
      className={cn(TRACK, "flex flex-col gap-1 py-1", className)}
    >
      {rows.map(({ key, blocks }) => (
        <div key={key} className="relative min-h-0 flex-1">
          {blocks.map((block) => (
            <span
              key={block.slot.id}
              title={block.label}
              className={cn(block.className, "inset-y-0", !timesAfter && "rounded-sm")}
              style={block.style}
            >
              {timesAfter && new Date(block.slot.startsAt) > timesAfter && (
                <span className="hidden @[2.25rem]:inline">{block.text}</span>
              )}
            </span>
          ))}
        </div>
      ))}
      <span className="bg-card/60 pointer-events-none absolute inset-y-0 left-0 w-(--now)" />
      <span className="bg-foreground pointer-events-none absolute -inset-y-1 left-(--now) w-0.5 -translate-x-1/2 rounded-full" />
    </div>
  )
}

// A connected customer's day: one tall track, with the times written in the slots still to come
export function AreaToday({
  name,
  day,
  now,
  slots,
}: {
  name: string
  day: string
  now: Date
  slots: TimelineSlot[]
}) {
  return (
    <TodayFrame date={formatDay(day)}>
      <DayClock day={day} startedAt={now.getTime()}>
        <DayTrack
          day={day}
          name={name}
          lanes={[{ key: "area", slots }]}
          timesAfter={now}
          className="h-14"
        />
        <HourAxis />
      </DayClock>
    </TodayFrame>
  )
}

// Everyone else's: a track per zone, each name opening the zone's schedule
export async function ZonesToday() {
  await connection()
  const now = new Date()
  const today = dhakaDayOf(now)
  const areas = await getAreas()

  if (!areas.success) {
    return <ApiError error={areas} />
  }

  const zones = zonesOf(areas.data)
  const results = await Promise.all(zones.map(({ id }) => getZoneDay(id, today)))
  const failure = results.find((result) => !result.success)

  if (failure && !failure.success) {
    return <ApiError error={failure} />
  }

  return (
    <TodayFrame date={formatDay(today)}>
      <DayClock day={today} startedAt={now.getTime()} labelClassName={PAST_NAMES}>
        <ul className="flex flex-col gap-2">
          {zones.map((zone, index) => {
            const result = results[index]
            const slots = result.success ? planned(result.data.slots) : []

            return (
              <li key={zone.id} className={NAMED_ROW}>
                <span className="flex items-baseline gap-2 text-sm">
                  <Link
                    href={`/schedules?zoneId=${zone.id}`}
                    className="truncate font-medium underline-offset-4 hover:underline"
                  >
                    {zone.name}
                  </Link>
                  {slots.length === 0 && (
                    <span className="text-muted-foreground shrink-0 text-xs">None today</span>
                  )}
                </span>
                <DayTrack
                  day={today}
                  name={zone.name}
                  lanes={zone.feeders.map(({ id }) => ({
                    key: id,
                    slots: slots.filter(({ feederId }) => feederId === id),
                  }))}
                />
              </li>
            )
          })}
        </ul>
        <div className={PAST_NAMES}>
          <HourAxis />
        </div>
      </DayClock>
    </TodayFrame>
  )
}

// The panel while its slots load: the real hours and empty tracks, a customer's one or three zones
export function TodaySkeleton({ area = false }: { area?: boolean }) {
  return (
    <LoadingArea>
      <TodayFrame date={<SkeletonText className="w-28" />}>
        <div className="flex flex-col gap-2">
          <div className="h-4" />
          {area ? (
            <div className={cn(TRACK, "h-14 animate-pulse")} />
          ) : (
            [0, 1, 2].map((zone) => (
              <div key={zone} className={NAMED_ROW}>
                <SkeletonText className="w-20 text-sm" />
                <div className={cn(TRACK, "animate-pulse")} />
              </div>
            ))
          )}
          <div className={area ? undefined : PAST_NAMES}>
            <HourAxis />
          </div>
        </div>
      </TodayFrame>
    </LoadingArea>
  )
}

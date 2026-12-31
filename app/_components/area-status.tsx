import Link from "next/link"
import { connection } from "next/server"

import { slotsTouching } from "@/components/shared/slot-timeline"
import { apiFetch } from "@/lib/api"
import { reportsHref } from "@/lib/dashboard"
import { dhakaDayOf, dhakaEndTimeOf, dhakaTimeOf, shiftDay } from "@/lib/dhaka"
import { formatDateTime } from "@/lib/format"
import { getAreas } from "@/lib/grid"
import { getActiveOutages } from "@/lib/outages"
import type { OutageStatus, Schedule } from "@/lib/types"

import { HeroFrame, outlineButton, primaryButton } from "./hero"
import { AreaToday } from "./today-timeline"

// Where an open outage stands, after "Outage confirmed at …"
const STAGES: Record<Exclude<OutageStatus, "RESTORED">, string> = {
  CONFIRMED: "waiting for a technician",
  ASSIGNED: "a technician is on the way",
  IN_PROGRESS: "repair in progress",
}

/*
A connected customer's hero: the power in their area right now. An open outage on the area comes
first (with its status page), then a confirmed load shedding slot under way, else the power is on
and the rest of today's slots are listed. Under each, today's load shedding on a 24-hour track.
Read at request time; each part that fails to load is left out rather than failing the page
*/
export async function AreaStatus({ areaId }: { areaId: string }) {
  await connection()
  const now = new Date()
  const today = dhakaDayOf(now)
  const [areas, active, schedule] = await Promise.all([
    getAreas(),
    getActiveOutages(),
    // From yesterday, so a slot running past midnight into today is there
    apiFetch<Schedule>(`/schedules?areaId=${areaId}&from=${shiftDay(today, -1)}&to=${today}`),
  ])

  const area = areas.success ? areas.data.find(({ id }) => id === areaId) : undefined
  const name = area?.name ?? "your area"
  const scheduleHref = `/schedules?areaId=${areaId}`
  const scheduleLink = (
    <Link href={scheduleHref} className={outlineButton}>
      See schedule
    </Link>
  )

  const todaySlots = schedule.success ? slotsTouching(today, schedule.data.slots) : []
  const timeline = schedule.success && (
    <AreaToday name={name} day={today} now={now} slots={todaySlots} />
  )

  const outage = active.success
    ? active.data.find(({ areas }) => areas.some(({ id }) => id === areaId))
    : undefined

  if (outage && outage.status !== "RESTORED") {
    return (
      <div>
        <HeroFrame
          eyebrow="Your area"
          title={`Power is out in ${name}`}
          text={`Outage confirmed ${formatDateTime(outage.confirmedAt)}; ${STAGES[outage.status]}.`}
        >
          <Link href={`/outages/${outage.id}`} className={primaryButton}>
            Follow the repair
          </Link>
          {scheduleLink}
        </HeroFrame>
        {timeline}
      </div>
    )
  }

  const slots = todaySlots
    .filter(({ status }) => status !== "CANCELLED")
    .toSorted((a, b) => a.startsAt.localeCompare(b.startsAt))
  const underWay = slots.find(
    ({ status, startsAt, endsAt }) =>
      status === "CONFIRMED" && new Date(startsAt) <= now && now < new Date(endsAt),
  )
  const reportLink = (
    <Link href={reportsHref()} className={primaryButton}>
      Report an outage
    </Link>
  )

  if (underWay) {
    const backAt = dhakaEndTimeOf(underWay.startsAt, underWay.endsAt)
    // An older slot running past midnight; one ending at midnight is "midnight"
    const tomorrow = backAt !== "24:00" && dhakaDayOf(underWay.endsAt) !== today

    return (
      <div>
        <HeroFrame
          eyebrow="Your area"
          title={`Load shedding in ${name}`}
          text={`Power is back at ${backAt === "24:00" ? "midnight" : backAt}${tomorrow ? " tomorrow" : ""}.`}
        >
          {reportLink}
          {scheduleLink}
        </HeroFrame>
        {timeline}
      </div>
    )
  }

  const later = slots
    .filter(({ endsAt }) => new Date(endsAt) > now)
    .map(
      ({ startsAt, endsAt, status }) =>
        `${dhakaTimeOf(startsAt)}–${dhakaEndTimeOf(startsAt, endsAt)}${status === "TENTATIVE" ? " (tentative)" : ""}`,
    )

  return (
    <div>
      <HeroFrame
        eyebrow="Your area"
        title={`Power is on in ${name}`}
        text={
          !schedule.success
            ? "Today's load shedding couldn't be loaded."
            : later.length > 0
              ? `Load shedding later today: ${later.join(", ")}.`
              : "No load shedding for the rest of today."
        }
      >
        {reportLink}
        {scheduleLink}
      </HeroFrame>
      {timeline}
    </div>
  )
}

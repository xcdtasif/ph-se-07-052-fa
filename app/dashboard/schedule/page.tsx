import type { Metadata } from "next"
import { Suspense } from "react"

import { isDate } from "@/lib/dhaka"

import { ZoneSchedule, ZoneScheduleSkeleton } from "./_components/zone-schedule"

export const metadata: Metadata = {
  title: "Schedules",
}

// Reads the URL, so it renders at request time; a bad `from` falls back to this week
async function ScheduleWeek({
  searchParams,
}: Pick<PageProps<"/dashboard/schedule">, "searchParams">) {
  const { from } = await searchParams

  return (
    <Suspense key={String(from)} fallback={<ZoneScheduleSkeleton />}>
      <ZoneSchedule from={typeof from === "string" && isDate(from) ? from : undefined} />
    </Suspense>
  )
}

/*
The Zone Manager's zone's load shedding a week at a time: add tentative slots, move or cancel
them, and confirm a day. Zone Managers only; anyone else sees the refusal in place
*/
export default function SchedulePage({ searchParams }: PageProps<"/dashboard/schedule">) {
  return (
    <section className="flex flex-col gap-6">
      <Suspense fallback={<ZoneScheduleSkeleton />}>
        <ScheduleWeek searchParams={searchParams} />
      </Suspense>
    </section>
  )
}

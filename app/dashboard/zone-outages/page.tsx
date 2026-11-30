import type { Metadata } from "next"
import { Suspense } from "react"

import { Loader } from "@/components/shared/loader"
import { outageStatusLabel } from "@/components/shared/outage-status-badge"
import { StatusFilterSkeleton } from "@/components/shared/status-filter"
import { parseStatus } from "@/lib/dashboard"
import { parsePage } from "@/lib/pagination"
import { OUTAGE_STATUSES } from "@/lib/types"

import {
  ConfirmOutageAction,
  ZoneOutageStatusFilter,
  ZoneOutages,
} from "./_components/zone-outages"

export const metadata: Metadata = {
  title: "Outages",
}

/*
Reads the URL, so it renders at request time. A new status or page keeps the current rows, faded,
until the next ones swap in, so nothing above them moves
*/
async function OutagesList({
  searchParams,
}: Pick<PageProps<"/dashboard/zone-outages">, "searchParams">) {
  const query = await searchParams
  const page = parsePage(query.page)
  const status = parseStatus(OUTAGE_STATUSES, query.status)

  return (
    <div className="flex flex-col gap-6">
      <ZoneOutageStatusFilter
        status={status}
        action={
          // It can be left out (a lookup fails), so nothing holds its place
          <Suspense fallback={null}>
            <ConfirmOutageAction />
          </Suspense>
        }
      />
      {/* A page change jumps here, to the top of the table */}
      <div id="outages" className="jump-target-4">
        <Suspense fallback={<Loader />}>
          <ZoneOutages page={page} status={status} />
        </Suspense>
      </div>
    </div>
  )
}

// The first load: the status pills' row too, so the table doesn't move down when it arrives
function OutagesPageSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden="true">
      <StatusFilterSkeleton statuses={OUTAGE_STATUSES} statusLabel={outageStatusLabel} />
      <Loader />
    </div>
  )
}

/*
The outages in the Zone Manager's zone, to assign a technician to or hand to another before work
starts, and to confirm one no customer has reported yet. Zone Managers only: the backend refuses anyone else, and the error shows in place
*/
export default function ZoneOutagesPage({ searchParams }: PageProps<"/dashboard/zone-outages">) {
  return (
    <section className="flex flex-col gap-6">
      <Suspense fallback={<OutagesPageSkeleton />}>
        <OutagesList searchParams={searchParams} />
      </Suspense>
    </section>
  )
}

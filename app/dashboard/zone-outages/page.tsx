import type { Metadata } from "next"
import { Suspense } from "react"

import { SkeletonButton } from "@/components/shared/skeleton-button"
import { parseStatus } from "@/lib/dashboard"
import { parsePage } from "@/lib/pagination"
import { OUTAGE_STATUSES } from "@/lib/types"

import {
  ConfirmOutageAction,
  ZoneOutageStatusFilter,
  ZoneOutages,
  ZoneOutagesSkeleton,
} from "./_components/zone-outages"
import Loading from "./loading"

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
          <Suspense fallback={<SkeletonButton label="Confirm outage" size="sm" />}>
            <ConfirmOutageAction />
          </Suspense>
        }
      />
      {/* A page change jumps here, to the top of the table */}
      <div id="outages" className="jump-target-4">
        <Suspense fallback={<ZoneOutagesSkeleton />}>
          <ZoneOutages page={page} status={status} />
        </Suspense>
      </div>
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
      <Suspense fallback={<Loading />}>
        <OutagesList searchParams={searchParams} />
      </Suspense>
    </section>
  )
}

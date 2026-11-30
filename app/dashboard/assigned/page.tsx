import type { Metadata } from "next"
import { Suspense } from "react"

import { Loader } from "@/components/shared/loader"
import { outageStatusLabel } from "@/components/shared/outage-status-badge"
import { StatusFilterSkeleton } from "@/components/shared/status-filter"
import { ASSIGNED_STATUSES, parseStatus } from "@/lib/dashboard"
import { parsePage } from "@/lib/pagination"

import { AssignedOutages, AssignedStatusFilter } from "./_components/assigned-outages"

export const metadata: Metadata = {
  title: "Assigned outages",
}

/*
Reads the URL, so it renders at request time. A new status or page keeps the current rows, faded,
until the next ones swap in, so nothing above them moves
*/
async function OutagesList({
  searchParams,
}: Pick<PageProps<"/dashboard/assigned">, "searchParams">) {
  const query = await searchParams
  const page = parsePage(query.page)
  const status = parseStatus(ASSIGNED_STATUSES, query.status)

  return (
    <div className="flex flex-col gap-6">
      <AssignedStatusFilter status={status} />
      {/* A page change jumps here, to the top of the table */}
      <div id="outages" className="jump-target-4">
        <Suspense fallback={<Loader />}>
          <AssignedOutages page={page} status={status} />
        </Suspense>
      </div>
    </div>
  )
}

// The first load: the status pills' row too, so the table doesn't move down when it arrives
function AssignedPageSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden="true">
      <StatusFilterSkeleton statuses={ASSIGNED_STATUSES} statusLabel={outageStatusLabel} />
      <Loader />
    </div>
  )
}

// Technicians only: the backend refuses anyone else, and the error shows in place
export default function AssignedPage({ searchParams }: PageProps<"/dashboard/assigned">) {
  return (
    <section className="flex flex-col gap-6">
      <Suspense fallback={<AssignedPageSkeleton />}>
        <OutagesList searchParams={searchParams} />
      </Suspense>
    </section>
  )
}

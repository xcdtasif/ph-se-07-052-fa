import type { Metadata } from "next"
import { Suspense } from "react"

import { Loader } from "@/components/shared/loader"
import { requestStatusLabel } from "@/components/shared/request-status-badge"
import { StatusFilterSkeleton } from "@/components/shared/status-filter"
import { parseStatus } from "@/lib/dashboard"
import { parsePage } from "@/lib/pagination"
import { SERVICE_REQUEST_STATUSES } from "@/lib/types"

import { RequestStatusFilter, ZoneRequests } from "./_components/zone-requests"

export const metadata: Metadata = {
  title: "Service requests",
}

/*
Reads the URL, so it renders at request time. A new status or page keeps the current rows, faded,
until the next ones swap in, so nothing above them moves
*/
async function RequestsList({
  searchParams,
}: Pick<PageProps<"/dashboard/requests">, "searchParams">) {
  const query = await searchParams
  const page = parsePage(query.page)
  const status = parseStatus(SERVICE_REQUEST_STATUSES, query.status)

  return (
    <div className="flex flex-col gap-6">
      <RequestStatusFilter status={status} />
      {/* A page change jumps here, to the top of the table */}
      <div id="requests" className="jump-target-4">
        <Suspense fallback={<Loader />}>
          <ZoneRequests page={page} status={status} />
        </Suspense>
      </div>
    </div>
  )
}

// The first load: the status pills' row too, so the table doesn't move down when it arrives
function RequestsPageSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden="true">
      <StatusFilterSkeleton statuses={SERVICE_REQUEST_STATUSES} statusLabel={requestStatusLabel} />
      <Loader />
    </div>
  )
}

/*
The Zone Manager's zone's connection, move, meter change and disconnection requests, to approve or
reject. Zone Managers only: the backend refuses customers and technicians, and the error shows in
place
*/
export default function RequestsPage({ searchParams }: PageProps<"/dashboard/requests">) {
  return (
    <section className="flex flex-col gap-6">
      <Suspense fallback={<RequestsPageSkeleton />}>
        <RequestsList searchParams={searchParams} />
      </Suspense>
    </section>
  )
}

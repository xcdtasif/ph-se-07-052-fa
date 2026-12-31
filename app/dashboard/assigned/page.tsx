import type { Metadata } from "next"
import { Suspense } from "react"

import { ASSIGNED_STATUSES, parseStatus } from "@/lib/dashboard"
import { parsePage } from "@/lib/pagination"

import {
  AssignedOutages,
  AssignedStatusFilter,
  AssignedOutagesSkeleton,
} from "./_components/assigned-outages"
import Loading from "./loading"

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
        <Suspense fallback={<AssignedOutagesSkeleton />}>
          <AssignedOutages page={page} status={status} />
        </Suspense>
      </div>
    </div>
  )
}

// Technicians only: the backend refuses anyone else, and the error shows in place
export default function AssignedPage({ searchParams }: PageProps<"/dashboard/assigned">) {
  return (
    <section className="flex flex-col gap-6">
      <Suspense fallback={<Loading />}>
        <OutagesList searchParams={searchParams} />
      </Suspense>
    </section>
  )
}

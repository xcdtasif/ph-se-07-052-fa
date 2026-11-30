import type { Metadata } from "next"
import { Suspense } from "react"

import { applicationStatusLabel } from "@/components/shared/application-status-badge"
import { Loader } from "@/components/shared/loader"
import { StatusFilterSkeleton } from "@/components/shared/status-filter"
import { parseStatus } from "@/lib/dashboard"
import { parsePage } from "@/lib/pagination"
import { APPLICATION_STATUSES } from "@/lib/types"

import { ApplicationStatusFilter, MyApplications } from "./_components/my-applications"

export const metadata: Metadata = {
  title: "Applications",
}

/*
Reads the URL, so it renders at request time. A new status or page keeps the current rows, faded,
until the next ones swap in, so nothing above them moves
*/
async function ApplicationsList({
  searchParams,
}: Pick<PageProps<"/dashboard/applications">, "searchParams">) {
  const query = await searchParams
  const page = parsePage(query.page)
  const status = parseStatus(APPLICATION_STATUSES, query.status)

  return (
    <div className="flex flex-col gap-6">
      <ApplicationStatusFilter status={status} />
      {/* A page change jumps here, to the top of the table */}
      <div id="applications" className="jump-target-4">
        <Suspense fallback={<Loader />}>
          <MyApplications page={page} status={status} />
        </Suspense>
      </div>
    </div>
  )
}

// The first load: the status pills' row too, so the table doesn't move down when it arrives
function ApplicationsPageSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden="true">
      <StatusFilterSkeleton statuses={APPLICATION_STATUSES} statusLabel={applicationStatusLabel} />
      <Loader />
    </div>
  )
}

export default function ApplicationsPage({ searchParams }: PageProps<"/dashboard/applications">) {
  return (
    <section className="flex flex-col gap-6">
      <Suspense fallback={<ApplicationsPageSkeleton />}>
        <ApplicationsList searchParams={searchParams} />
      </Suspense>
    </section>
  )
}

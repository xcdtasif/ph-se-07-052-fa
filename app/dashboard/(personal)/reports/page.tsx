import { Plug } from "lucide-react"
import type { Metadata } from "next"
import { Suspense } from "react"

import { ApiError } from "@/components/shared/api-error"
import { EmptyState } from "@/components/shared/empty-state"
import { Loader } from "@/components/shared/loader"
import { reportStatusLabel } from "@/components/shared/report-status-badge"
import { StatusFilterSkeleton } from "@/components/shared/status-filter"
import { getCurrentUser } from "@/lib/auth-fetch"
import { parseStatus } from "@/lib/dashboard"
import { getAreas } from "@/lib/grid"
import { parsePage } from "@/lib/pagination"
import { CONNECTION_HREF } from "@/lib/service-requests"
import { OUTAGE_REPORT_STATUSES } from "@/lib/types"

import { MyReports, ReportStatusFilter } from "./_components/my-reports"
import { ReportDialog } from "./_components/report-dialog"

export const metadata: Metadata = {
  title: "Outage reports",
}

// The Report button, for a customer with a connection: reports are for the area it's in
async function ReportAction() {
  const me = await getCurrentUser()
  const customer = me.success ? me.data.customer : null

  if (!customer) {
    return null
  }

  const areas = await getAreas()
  const area = areas.success ? areas.data.find(({ id }) => id === customer.areaId) : undefined

  return <ReportDialog areaName={area?.name ?? "your area"} />
}

// Reports need a connection's area, so a user without one is sent to request one
function NoConnection() {
  return (
    <EmptyState
      icon={Plug}
      message="Request a connection to report outages in your area."
      action={{ href: CONNECTION_HREF, label: "Go to your connection" }}
    />
  )
}

/*
Reads the URL, so it renders at request time. A new status or page keeps the current rows, faded,
until the next ones swap in, so nothing above them moves
*/
async function ReportsList({
  searchParams,
}: Pick<PageProps<"/dashboard/reports">, "searchParams">) {
  const [me, query] = await Promise.all([getCurrentUser(), searchParams])

  if (!me.success) {
    return <ApiError error={me} />
  }

  if (!me.data.customer) {
    return <NoConnection />
  }

  const page = parsePage(query.page)
  const status = parseStatus(OUTAGE_REPORT_STATUSES, query.status)

  return (
    <div className="flex flex-col gap-6">
      <ReportStatusFilter
        status={status}
        action={
          // It can be left out (a lookup fails), so nothing holds its place
          <Suspense fallback={null}>
            <ReportAction />
          </Suspense>
        }
      />
      {/* A page change jumps here, to the top of the table */}
      <div id="reports" className="jump-target-4">
        <Suspense fallback={<Loader />}>
          <MyReports page={page} status={status} />
        </Suspense>
      </div>
    </div>
  )
}

// The first load: the status pills' row too, so the table doesn't move down when it arrives
function ReportsPageSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden="true">
      <StatusFilterSkeleton statuses={OUTAGE_REPORT_STATUSES} statusLabel={reportStatusLabel} />
      <Loader />
    </div>
  )
}

export default function ReportsPage({ searchParams }: PageProps<"/dashboard/reports">) {
  return (
    <section className="flex flex-col gap-6">
      <Suspense fallback={<ReportsPageSkeleton />}>
        <ReportsList searchParams={searchParams} />
      </Suspense>
    </section>
  )
}

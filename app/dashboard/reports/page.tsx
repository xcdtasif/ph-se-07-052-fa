import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

import { ApiError } from "@/components/shared/api-error"
import { PageHeader } from "@/components/shared/page-header"
import { buttonVariants } from "@/components/ui/button"
import { getCurrentUser } from "@/lib/auth-fetch"
import { parseStatus } from "@/lib/dashboard"
import { getAreas } from "@/lib/grid"
import { parsePage } from "@/lib/pagination"
import { OUTAGE_REPORT_STATUSES } from "@/lib/types"

import { MyReports, MyReportsSkeleton, ReportStatusFilter } from "./_components/my-reports"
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

// Reports need a connection's area, so a user without one is sent to set it up
function NoConnection() {
  return (
    <div className="text-muted-foreground empty-state flex flex-col items-center gap-4">
      <p>Add your electricity connection to report outages in your area.</p>
      <Link
        href="/profile"
        className={buttonVariants({ variant: "outline", size: "sm", className: "text-sm" })}
      >
        Go to your profile
      </Link>
    </div>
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
      <ReportStatusFilter status={status} />
      {/* A page change jumps here, to the top of the table */}
      <div id="reports" className="jump-target-4">
        <Suspense fallback={<MyReportsSkeleton />}>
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
      <div className="skeleton h-9 w-full max-w-md rounded-lg" />
      <MyReportsSkeleton />
    </div>
  )
}

export default function ReportsPage({ searchParams }: PageProps<"/dashboard/reports">) {
  return (
    <section className="flex flex-col gap-6">
      <PageHeader
        title="Outage reports"
        action={
          <Suspense fallback={<div className="skeleton h-7 w-32 rounded-lg" aria-hidden="true" />}>
            <ReportAction />
          </Suspense>
        }
      />
      <Suspense fallback={<ReportsPageSkeleton />}>
        <ReportsList searchParams={searchParams} />
      </Suspense>
    </section>
  )
}

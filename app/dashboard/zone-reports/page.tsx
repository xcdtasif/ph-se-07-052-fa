import type { Metadata } from "next"
import { Suspense } from "react"

import { parseStatus } from "@/lib/dashboard"
import { parsePage } from "@/lib/pagination"
import { OUTAGE_REPORT_STATUSES } from "@/lib/types"

import {
  ZoneReportStatusFilter,
  ZoneReports,
  ZoneReportsSkeleton,
} from "./_components/zone-reports"
import Loading from "./loading"

export const metadata: Metadata = {
  title: "Outage reports",
}

/*
Reads the URL, so it renders at request time. A new status or page keeps the current rows, faded,
until the next ones swap in, so nothing above them moves
*/
async function ReportsList({
  searchParams,
}: Pick<PageProps<"/dashboard/zone-reports">, "searchParams">) {
  const query = await searchParams
  const page = parsePage(query.page)
  const status = parseStatus(OUTAGE_REPORT_STATUSES, query.status)

  return (
    <div className="flex flex-col gap-6">
      <ZoneReportStatusFilter status={status} />
      {/* A page change jumps here, to the top of the table */}
      <div id="reports" className="jump-target-4">
        <Suspense fallback={<ZoneReportsSkeleton />}>
          <ZoneReports page={page} status={status} />
        </Suspense>
      </div>
    </div>
  )
}

/*
Customers' outage reports from the Zone Manager's zone, to confirm as an outage or dismiss. Zone
Managers only: the backend refuses anyone else, and the error shows in place
*/
export default function ZoneReportsPage({ searchParams }: PageProps<"/dashboard/zone-reports">) {
  return (
    <section className="flex flex-col gap-6">
      <Suspense fallback={<Loading />}>
        <ReportsList searchParams={searchParams} />
      </Suspense>
    </section>
  )
}

import { MessageSquareWarning } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"

import { ApiError } from "@/components/shared/api-error"
import { ListEmptyState } from "@/components/shared/empty-state"
import { LoadingArea } from "@/components/shared/loading-area"
import { Pagination } from "@/components/shared/pagination"
import {
  ReportStatusBadge,
  reportStatusColors,
  reportStatusLabel,
} from "@/components/shared/report-status-badge"
import { SkeletonRows } from "@/components/shared/skeleton-rows"
import { StatusFilter } from "@/components/shared/status-filter"
import { TableFrame } from "@/components/shared/table-frame"
import { TableCell, TableRow } from "@/components/ui/table"
import { authFetch } from "@/lib/auth-fetch"
import { reportsHref } from "@/lib/dashboard"
import { formatDateTime } from "@/lib/format"
import { pageTotals } from "@/lib/pagination"
import { OUTAGE_REPORT_STATUSES, type OutageReport, type OutageReportStatus } from "@/lib/types"

const PAGE_SIZE = 10

/*
The date, area, outcome and status columns are fixed widths; the note takes what's left. The
outcome is text in every row: a link to the outage once confirmed (a link, not a button, as the
other rows' outcomes are words), or the Zone Manager's reason for a dismissal. Long
text is cut short, with the whole of it on hover. Below 62rem the table scrolls sideways
*/
const COLUMNS = [
  { label: "Reported", width: "w-44" },
  { label: "Area", width: "w-48" },
  { label: "Note", width: undefined },
  { label: "Outcome", width: "w-64" },
  { label: "Status", width: "w-32" },
]

function ReportsFrame({ children }: { children: ReactNode }) {
  return (
    <TableFrame columns={COLUMNS} tableClassName="min-w-248">
      {children}
    </TableFrame>
  )
}

export function MyReportsSkeleton() {
  return (
    <LoadingArea>
      <ReportsFrame>
        <SkeletonRows columns={COLUMNS} />
      </ReportsFrame>
    </LoadingArea>
  )
}

export function ReportStatusFilter({
  status,
  action,
}: {
  status?: OutageReportStatus
  action?: ReactNode
}) {
  return (
    <StatusFilter
      label="Filter reports by status"
      statuses={OUTAGE_REPORT_STATUSES}
      status={status}
      href={(option) => reportsHref(option)}
      statusLabel={reportStatusLabel}
      statusColors={reportStatusColors}
      listId="reports"
      action={action}
    />
  )
}

function Outcome({ report }: { report: OutageReport }) {
  if (report.outageId) {
    return (
      <Link href={`/outages/${report.outageId}`} className="link-underline">
        See the outage
      </Link>
    )
  }

  if (report.dismissReason) {
    return <span title={report.dismissReason}>{report.dismissReason}</span>
  }

  return <span className="text-muted-foreground">Waiting for the Zone Manager</span>
}

// Per-user, uncached: reads cookies, so it sits inside <Suspense>
export async function MyReports({ page, status }: { page: number; status?: OutageReportStatus }) {
  const result = await authFetch<OutageReport[]>(
    `/outage-reports/me?page=${page}&limit=${PAGE_SIZE}${status ? `&status=${status}` : ""}`,
  )

  if (!result.success) {
    return <ApiError error={result} />
  }

  const { data: reports } = result
  const { total, totalPages } = pageTotals(result, PAGE_SIZE)

  if (reports.length === 0) {
    // Past the last page, none with this status, or no reports at all
    return (
      <ListEmptyState
        icon={MessageSquareWarning}
        noun="reports"
        total={total}
        firstPageHref={reportsHref(status)}
        filtered={status && { message: `No ${reportStatusLabel(status).toLowerCase()} reports.` }}
        empty={{
          message: "No reports yet. If your power goes out outside load shedding, report it here.",
        }}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <ReportsFrame>
        {reports.map((report) => (
          <TableRow key={report.id} className="h-12">
            <TableCell className="text-muted-foreground tabular-nums">
              {formatDateTime(report.createdAt)}
            </TableCell>
            <TableCell className="font-medium" title={report.area.name}>
              {report.area.name}
            </TableCell>
            <TableCell title={report.description ?? undefined}>
              {report.description ?? <span className="text-muted-foreground">N/A</span>}
            </TableCell>
            <TableCell>
              <Outcome report={report} />
            </TableCell>
            <TableCell>
              <ReportStatusBadge status={report.status} />
            </TableCell>
          </TableRow>
        ))}
      </ReportsFrame>
      <Pagination
        label="Reports pagination"
        page={page}
        totalPages={totalPages}
        href={(target) => reportsHref(status, target)}
        scrollTo="reports"
      />
    </div>
  )
}

import Link from "next/link"
import type { ReactNode } from "react"

import { ApiError } from "@/components/shared/api-error"
import { Pagination, PaginationSkeleton } from "@/components/shared/pagination"
import {
  ReportStatusBadge,
  reportStatusColors,
  reportStatusLabel,
} from "@/components/shared/report-status-badge"
import { SkeletonText } from "@/components/shared/skeleton-text"
import { StatusFilter } from "@/components/shared/status-filter"
import { buttonVariants } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { authFetch } from "@/lib/auth-fetch"
import { reportsHref } from "@/lib/dashboard"
import { formatDateTime } from "@/lib/format"
import { OUTAGE_REPORT_STATUSES, type OutageReport, type OutageReportStatus } from "@/lib/types"

const PAGE_SIZE = 10

/*
The date, area, outcome and status columns are fixed widths; the note takes what's left. The
outcome is the outage's page once confirmed, or the Zone Manager's reason for a dismissal. Long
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
    <div className="bg-card overflow-hidden rounded-xl border">
      <Table className="min-w-248 table-fixed [&_td]:truncate [&_td]:px-4">
        <colgroup>
          {COLUMNS.map(({ label, width }) => (
            <col key={label} className={width} />
          ))}
        </colgroup>
        <TableHeader className="sr-only">
          <TableRow>
            {COLUMNS.map(({ label }) => (
              <TableHead key={label}>{label}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>{children}</TableBody>
      </Table>
    </div>
  )
}

export function ReportStatusFilter({ status }: { status?: OutageReportStatus }) {
  return (
    <StatusFilter
      label="Filter reports by status"
      statuses={OUTAGE_REPORT_STATUSES}
      status={status}
      href={(option) => reportsHref(option)}
      statusLabel={reportStatusLabel}
      statusColors={reportStatusColors}
      listId="reports"
    />
  )
}

export function MyReportsSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden="true">
      <ReportsFrame>
        {Array.from({ length: PAGE_SIZE }, (_, index) => (
          <TableRow key={index} className="h-12 hover:bg-transparent">
            <TableCell>
              <SkeletonText className="w-28" />
            </TableCell>
            <TableCell>
              <SkeletonText className="w-28" />
            </TableCell>
            <TableCell>
              <SkeletonText className="w-3/4" />
            </TableCell>
            <TableCell>
              <SkeletonText className="w-36" />
            </TableCell>
            <TableCell>
              <div className="skeleton h-5 w-20 rounded-4xl" />
            </TableCell>
          </TableRow>
        ))}
      </ReportsFrame>
      <PaginationSkeleton />
    </div>
  )
}

const outlineButton = buttonVariants({ variant: "outline", size: "sm", className: "text-sm" })

// A row's button is the shorter size, so it doesn't crowd the row
const rowButton = buttonVariants({ variant: "outline", size: "xs" })

function Outcome({ report }: { report: OutageReport }) {
  if (report.outageId) {
    return (
      <Link href={`/outages/${report.outageId}`} className={rowButton}>
        View outage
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

  const { data: reports, meta } = result
  const total = meta?.total ?? reports.length
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  if (reports.length === 0) {
    // Past the last page, none with this status, or no reports at all
    return (
      <div className="text-muted-foreground empty-state flex flex-col items-center gap-4">
        {total > 0 ? (
          <>
            <p>There are no reports on this page.</p>
            <Link href={reportsHref(status)} className={outlineButton}>
              Go to the first page
            </Link>
          </>
        ) : status ? (
          <p>No {reportStatusLabel(status).toLowerCase()} reports.</p>
        ) : (
          <p>No reports yet. If your power goes out outside load shedding, report it here.</p>
        )}
      </div>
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
              {report.description ?? <span className="text-muted-foreground">—</span>}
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

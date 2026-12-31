import { MessageSquareWarning } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"

import { ApiError } from "@/components/shared/api-error"
import { ClippedWords } from "@/components/shared/clipped-words"
import { ListEmptyState } from "@/components/shared/empty-state"
import { LoadingArea } from "@/components/shared/loading-area"
import { Pagination } from "@/components/shared/pagination"
import {
  ReportStatusBadge,
  reportStatusColors,
  reportStatusLabel,
} from "@/components/shared/report-status-badge"
import { RowActions } from "@/components/shared/row-actions"
import { SkeletonRows } from "@/components/shared/skeleton-rows"
import { StatusFilter } from "@/components/shared/status-filter"
import { TableFrame } from "@/components/shared/table-frame"
import { TableCell, TableRow } from "@/components/ui/table"
import { authFetch } from "@/lib/auth-fetch"
import { zoneReportsHref } from "@/lib/dashboard"
import { formatDateTime } from "@/lib/format"
import { pageTotals } from "@/lib/pagination"
import { OUTAGE_REPORT_STATUSES, type OutageReportStatus, type ZoneOutageReport } from "@/lib/types"

import { TriageDialog } from "./triage-dialogs"

const PAGE_SIZE = 10

/*
Fixed widths that fit each column's widest value ("27 Sept 2026, 23:59", "Customer 01", "Mirpur
10, Block C", the Confirm and Dismiss icons); the customer's note takes what's left. The outcome
is the outage's page once linked, or the dismissal's reason. Below 65rem the table scrolls
sideways
*/
const COLUMNS = [
  { label: "Reported", width: "w-44" },
  { label: "Customer", width: "w-32" },
  { label: "Area", width: "w-44" },
  { label: "Note", width: undefined },
  { label: "Outcome", width: "w-48" },
  { label: "Status", width: "w-28" },
  { label: "Actions", width: "w-24" },
]

function ReportsFrame({ children }: { children: ReactNode }) {
  return (
    <TableFrame columns={COLUMNS} tableClassName="min-w-260">
      {children}
    </TableFrame>
  )
}

export function ZoneReportsSkeleton() {
  return (
    <LoadingArea>
      <ReportsFrame>
        <SkeletonRows columns={COLUMNS} />
      </ReportsFrame>
    </LoadingArea>
  )
}

export function ZoneReportStatusFilter({ status }: { status?: OutageReportStatus }) {
  return (
    <StatusFilter
      label="Filter reports by status"
      statuses={OUTAGE_REPORT_STATUSES}
      status={status}
      href={(option) => zoneReportsHref(option)}
      statusLabel={reportStatusLabel}
      statusColors={reportStatusColors}
      listId="reports"
    />
  )
}

const muted = (text: string) => <span className="text-muted-foreground">{text}</span>

function Outcome({ report }: { report: ZoneOutageReport }) {
  if (report.outageId) {
    return (
      <Link href={`/outages/${report.outageId}`} className="underline-offset-4 hover:underline">
        View the outage
      </Link>
    )
  }

  return report.dismissReason ? (
    <span title={report.dismissReason}>{report.dismissReason}</span>
  ) : (
    muted("N/A")
  )
}

// Per-user, uncached: reads cookies, so it sits inside <Suspense>
export async function ZoneReports({ page, status }: { page: number; status?: OutageReportStatus }) {
  const result = await authFetch<ZoneOutageReport[]>(
    `/outage-reports?page=${page}&limit=${PAGE_SIZE}${status ? `&status=${status}` : ""}`,
  )

  if (!result.success) {
    return <ApiError error={result} />
  }

  const { data: reports } = result
  const { total, totalPages } = pageTotals(result, PAGE_SIZE)

  if (reports.length === 0) {
    return (
      <ListEmptyState
        icon={MessageSquareWarning}
        noun="reports"
        total={total}
        firstPageHref={zoneReportsHref(status)}
        filtered={status && { message: `No ${reportStatusLabel(status).toLowerCase()} reports.` }}
        empty={{ message: "No outage reports in your zone yet." }}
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
            <TableCell className="font-medium" title={`Meter ${report.customer.meterNumber}`}>
              {report.customer.user.name}
            </TableCell>
            <TableCell title={`${report.area.name}, ${report.area.feeder.code}`}>
              <ClippedWords text={report.area.name} />
            </TableCell>
            <TableCell title={report.description ?? undefined}>
              {report.description ?? muted("N/A")}
            </TableCell>
            <TableCell>
              <Outcome report={report} />
            </TableCell>
            <TableCell>
              <ReportStatusBadge status={report.status} />
            </TableCell>
            {/* The buttons' focus rings need room past the cell */}
            <TableCell className="overflow-visible!">
              {report.status === "PENDING" && (
                <RowActions label={`Report from ${report.area.name}: actions`}>
                  <TriageDialog report={report} kind="confirm" />
                  <TriageDialog report={report} kind="dismiss" />
                </RowActions>
              )}
            </TableCell>
          </TableRow>
        ))}
      </ReportsFrame>
      <Pagination
        label="Reports pagination"
        page={page}
        totalPages={totalPages}
        href={(target) => zoneReportsHref(status, target)}
        scrollTo="reports"
      />
    </div>
  )
}

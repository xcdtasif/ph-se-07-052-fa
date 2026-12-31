import { Eye, FileText } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"

import { ApiError } from "@/components/shared/api-error"
import {
  ApplicationStatusBadge,
  applicationStatusColors,
  applicationStatusLabel,
} from "@/components/shared/application-status-badge"
import { ClippedWords } from "@/components/shared/clipped-words"
import { ListEmptyState } from "@/components/shared/empty-state"
import { LoadingArea } from "@/components/shared/loading-area"
import { Pagination } from "@/components/shared/pagination"
import { PayApplicationButton } from "@/components/shared/pay-application-button"
import { ActionLink, RowActions } from "@/components/shared/row-actions"
import { SkeletonRows } from "@/components/shared/skeleton-rows"
import { StatusFilter } from "@/components/shared/status-filter"
import { TableFrame } from "@/components/shared/table-frame"
import { TableCell, TableRow } from "@/components/ui/table"
import { applicationStatusHref } from "@/lib/applications"
import { authFetch } from "@/lib/auth-fetch"
import { applicationsHref } from "@/lib/dashboard"
import { formatBdt, formatDateTime } from "@/lib/format"
import { pageTotals } from "@/lib/pagination"
import { ROLE_LABELS } from "@/lib/roles"
import { APPLICATION_STATUSES, type Application, type ApplicationStatus } from "@/lib/types"

const PAGE_SIZE = 10

/*
Every column but the job is a fixed width that fits its widest value ("27 Sept 2026, 23:59",
"Zone Manager", "BDT 10,000", "Waiting for the fee", the View and Pay icons) with the cell's
padding; the job takes what's left. Below 57rem the table scrolls sideways
*/
const COLUMNS = [
  { label: "Applied", width: "w-44" },
  { label: "Job", width: undefined },
  { label: "Role", width: "w-32" },
  { label: "Fee", width: "w-28" },
  { label: "Status", width: "w-44" },
  { label: "Actions", width: "w-24" },
]

function ApplicationsFrame({ children }: { children: ReactNode }) {
  return (
    <TableFrame columns={COLUMNS} tableClassName="min-w-228">
      {children}
    </TableFrame>
  )
}

export function MyApplicationsSkeleton() {
  return (
    <LoadingArea>
      <ApplicationsFrame>
        <SkeletonRows columns={COLUMNS} />
      </ApplicationsFrame>
    </LoadingArea>
  )
}

export function ApplicationStatusFilter({ status }: { status?: ApplicationStatus }) {
  return (
    <StatusFilter
      label="Filter applications by status"
      statuses={APPLICATION_STATUSES}
      status={status}
      href={(option) => applicationsHref(option)}
      statusLabel={applicationStatusLabel}
      statusColors={applicationStatusColors}
      listId="applications"
    />
  )
}

// Per-user, uncached: reads cookies, so it sits inside <Suspense>
export async function MyApplications({
  page,
  status,
}: {
  page: number
  status?: ApplicationStatus
}) {
  const result = await authFetch<Application[]>(
    `/applications/me?page=${page}&limit=${PAGE_SIZE}${status ? `&status=${status}` : ""}`,
  )

  if (!result.success) {
    return <ApiError error={result} />
  }

  const { data: applications } = result
  const { total, totalPages } = pageTotals(result, PAGE_SIZE)

  if (applications.length === 0) {
    // Past the last page, none with this status, or no applications at all
    return (
      <ListEmptyState
        icon={FileText}
        noun="applications"
        total={total}
        firstPageHref={applicationsHref(status)}
        filtered={
          status && {
            message: `No applications marked ${applicationStatusLabel(status).toLowerCase()}.`,
          }
        }
        empty={{ message: "No applications yet.", action: { href: "/jobs", label: "Browse jobs" } }}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <ApplicationsFrame>
        {applications.map((application) => {
          const { jobPosting } = application

          return (
            <TableRow key={application.id} className="h-12">
              <TableCell className="text-muted-foreground tabular-nums">
                {formatDateTime(application.createdAt)}
              </TableCell>
              <TableCell className="font-medium">
                <Link href={`/jobs/${jobPosting.id}`} title={jobPosting.title} className="group">
                  <ClippedWords text={jobPosting.title} underline />
                </Link>
              </TableCell>
              <TableCell>{ROLE_LABELS[jobPosting.role]}</TableCell>
              <TableCell className="tabular-nums">{formatBdt(jobPosting.applicationFee)}</TableCell>
              <TableCell>
                <ApplicationStatusBadge status={application.status} />
              </TableCell>
              <TableCell>
                <RowActions label={`Your application for ${jobPosting.title}: actions`}>
                  {/* The status page, which the application's emails link to, with its CV */}
                  <ActionLink
                    href={applicationStatusHref(application.statusToken)}
                    label="View"
                    icon={<Eye />}
                  />
                  {application.status === "PAYMENT_PENDING" && (
                    <PayApplicationButton
                      statusToken={application.statusToken}
                      fee={jobPosting.applicationFee}
                    />
                  )}
                </RowActions>
              </TableCell>
            </TableRow>
          )
        })}
      </ApplicationsFrame>
      <Pagination
        label="Applications pagination"
        page={page}
        totalPages={totalPages}
        href={(target) => applicationsHref(status, target)}
        scrollTo="applications"
      />
    </div>
  )
}

import { FileText, ListPlus, UserCheck, X } from "lucide-react"
import type { ReactNode } from "react"

import { ApiError } from "@/components/shared/api-error"
import {
  ApplicationStatusBadge,
  applicationStatusColors,
  applicationStatusLabel,
} from "@/components/shared/application-status-badge"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { ListEmptyState } from "@/components/shared/empty-state"
import { LoadingArea } from "@/components/shared/loading-area"
import { Pagination } from "@/components/shared/pagination"
import { RowActions } from "@/components/shared/row-actions"
import { SkeletonRows } from "@/components/shared/skeleton-rows"
import { SkeletonText } from "@/components/shared/skeleton-text"
import { StatusFilter } from "@/components/shared/status-filter"
import { TableFrame } from "@/components/shared/table-frame"
import { TableCell, TableRow } from "@/components/ui/table"
import { authFetch } from "@/lib/auth-fetch"
import { postingApplicationsHref } from "@/lib/dashboard"
import { formatDateTime } from "@/lib/format"
import { pageTotals } from "@/lib/pagination"
import { ROLE_LABELS } from "@/lib/roles"
import {
  REVIEWABLE_STATUSES,
  type ApplicationStatus,
  type JobPosting,
  type ReviewApplication,
} from "@/lib/types"

import { reviewApplicationAction } from "../_actions/posting-actions"

const PAGE_SIZE = 10

/*
Fixed widths that fit each column's widest value ("27 Sept 2026, 23:59", "Customer 01",
"01712345678", "Not selected", the Shortlist and Reject icons); the email takes what's left.
Below 66rem the table scrolls sideways
*/
const COLUMNS = [
  { label: "Applied", width: "w-44" },
  { label: "Name", width: "w-32" },
  { label: "Email", width: undefined },
  { label: "Phone", width: "w-32" },
  { label: "CV", width: "w-20" },
  { label: "Status", width: "w-32" },
  { label: "Actions", width: "w-24" },
]

function ApplicationsFrame({ children }: { children: ReactNode }) {
  return (
    <TableFrame columns={COLUMNS} tableClassName="min-w-264">
      {children}
    </TableFrame>
  )
}

export function PostingApplicationsSkeleton() {
  return (
    <LoadingArea>
      <ApplicationsFrame>
        <SkeletonRows columns={COLUMNS} />
      </ApplicationsFrame>
    </LoadingArea>
  )
}

export function ApplicationStatusFilter({
  postingId,
  status,
}: {
  postingId: string
  status?: ApplicationStatus
}) {
  return (
    <StatusFilter
      label="Filter applications by status"
      statuses={REVIEWABLE_STATUSES}
      status={status}
      href={(option) => postingApplicationsHref(postingId, option)}
      statusLabel={applicationStatusLabel}
      statusColors={applicationStatusColors}
      listId="applications"
    />
  )
}

// The posting's facts under the header: role, zone, vacancies and how many are filled
export async function PostingSummary({ postingId }: { postingId: string }) {
  const [posting, hired] = await Promise.all([
    authFetch<JobPosting>(`/job-postings/${encodeURIComponent(postingId)}`),
    authFetch<ReviewApplication[]>(
      `/job-postings/${encodeURIComponent(postingId)}/applications?status=HIRED&limit=1`,
    ),
  ])

  if (!posting.success) {
    return <ApiError error={posting} />
  }

  const filled = hired.success ? (hired.meta?.total ?? hired.data.length) : null
  const { title, role, zone, vacancies } = posting.data

  return (
    <div className="flex flex-col gap-1">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      <p className="text-muted-foreground text-sm">
        {ROLE_LABELS[role]} in {zone.name} · {vacancies} {vacancies === 1 ? "vacancy" : "vacancies"}
        {filled !== null && `, ${filled} filled`}
      </p>
    </div>
  )
}

// At a one-line title's height
export function PostingSummarySkeleton() {
  return (
    <LoadingArea className="flex flex-col gap-1">
      <SkeletonText className="w-56 text-lg" />
      <SkeletonText className="w-72 max-w-full text-sm" />
    </LoadingArea>
  )
}

// What each status can move to, as the backend allows; HIRED and REJECTED are final
const reviewActions = (application: ReviewApplication) => {
  const reject = (
    <ConfirmDialog
      key="reject"
      trigger="Reject"
      icon={<X />}
      destructive
      title="Reject application"
      description="The applicant is told by email that their application wasn't successful. This is final."
      submit="Reject"
      action={reviewApplicationAction.bind(null, application.id, "REJECTED")}
    />
  )

  if (application.status === "SUBMITTED") {
    return [
      <ConfirmDialog
        key="shortlist"
        trigger="Shortlist"
        icon={<ListPlus />}
        title="Shortlist application"
        description="The applicant is told by email that they're shortlisted. You can hire them from the shortlist."
        submit="Shortlist"
        action={reviewApplicationAction.bind(null, application.id, "SHORTLISTED")}
      />,
      reject,
    ]
  }

  if (application.status === "SHORTLISTED") {
    return [
      <ConfirmDialog
        key="hire"
        trigger="Hire"
        icon={<UserCheck />}
        title="Hire applicant"
        description="They join in the posting's role and zone, on their existing account or a new one with this email, and get an email on how to log in."
        submit="Hire"
        action={reviewApplicationAction.bind(null, application.id, "HIRED")}
      />,
      reject,
    ]
  }

  return []
}

// Per-user, uncached: reads cookies, so it sits inside <Suspense>
export async function PostingApplications({
  postingId,
  page,
  status,
}: {
  postingId: string
  page: number
  status?: ApplicationStatus
}) {
  const result = await authFetch<ReviewApplication[]>(
    `/job-postings/${encodeURIComponent(postingId)}/applications?page=${page}&limit=${PAGE_SIZE}${status ? `&status=${status}` : ""}`,
  )

  if (!result.success) {
    return <ApiError error={result} />
  }

  const { data: applications } = result
  const { total, totalPages } = pageTotals(result, PAGE_SIZE)

  if (applications.length === 0) {
    return (
      <ListEmptyState
        icon={FileText}
        noun="applications"
        total={total}
        firstPageHref={postingApplicationsHref(postingId, status)}
        filtered={
          status && { message: `No ${applicationStatusLabel(status).toLowerCase()} applications.` }
        }
        empty={{ message: "No paid applications yet." }}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <ApplicationsFrame>
        {applications.map((application) => {
          const actions = reviewActions(application)

          return (
            <TableRow key={application.id} className="h-12">
              <TableCell className="text-muted-foreground tabular-nums">
                {formatDateTime(application.createdAt)}
              </TableCell>
              <TableCell className="font-medium" title={application.name}>
                {application.name}
              </TableCell>
              <TableCell title={application.email}>{application.email}</TableCell>
              <TableCell className="tabular-nums">{application.phone}</TableCell>
              <TableCell>
                <a
                  href={application.cvUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="underline underline-offset-4"
                >
                  Open
                </a>
              </TableCell>
              <TableCell
                title={
                  application.reviewedBy ? `Reviewed by ${application.reviewedBy.name}` : undefined
                }
              >
                <ApplicationStatusBadge status={application.status} />
              </TableCell>
              {/* The buttons' focus rings need room past the cell */}
              <TableCell className="overflow-visible!">
                {actions.length > 0 && (
                  <RowActions label={`${application.name}: actions`}>{actions}</RowActions>
                )}
              </TableCell>
            </TableRow>
          )
        })}
      </ApplicationsFrame>
      <Pagination
        label="Applications pagination"
        page={page}
        totalPages={totalPages}
        href={(target) => postingApplicationsHref(postingId, status, target)}
        scrollTo="applications"
      />
    </div>
  )
}

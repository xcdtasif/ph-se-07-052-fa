import { Briefcase, Lock, LockOpen, Pencil, Trash2 } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"

import { ApiError } from "@/components/shared/api-error"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { ListEmptyState } from "@/components/shared/empty-state"
import {
  JobStatusBadge,
  jobStatusColors,
  jobStatusLabel,
} from "@/components/shared/job-status-badge"
import { LoadingArea } from "@/components/shared/loading-area"
import { Pagination } from "@/components/shared/pagination"
import { ActionLink, RowActions } from "@/components/shared/row-actions"
import { SkeletonRows } from "@/components/shared/skeleton-rows"
import { StatusFilter } from "@/components/shared/status-filter"
import { TableFrame } from "@/components/shared/table-frame"
import { TableCell, TableRow } from "@/components/ui/table"
import { authFetch } from "@/lib/auth-fetch"
import { postingApplicationsHref, postingsHref } from "@/lib/dashboard"
import { formatBdt, formatDate } from "@/lib/format"
import { pageTotals } from "@/lib/pagination"
import { ROLE_LABELS } from "@/lib/roles"
import { JOB_POSTING_STATUSES, type JobPosting, type JobPostingStatus } from "@/lib/types"

import { deletePostingAction, setPostingStatusAction } from "../_actions/posting-actions"

const PAGE_SIZE = 10

/*
Fixed widths that fit each column's widest value ("Zone Manager", "Dhanmondi", "BDT 10,000", "31
Dec 2026", "To review", the Edit, Close and Delete icons); the title takes what's left and opens the
posting's applications. Below 77rem the table scrolls sideways
*/
const COLUMNS = [
  { label: "Title", width: undefined },
  { label: "Role", width: "w-32" },
  { label: "Zone", width: "w-28" },
  { label: "Vacancies", width: "w-24" },
  { label: "Fee", width: "w-28" },
  { label: "Deadline", width: "w-32" },
  { label: "To review", width: "w-28" },
  { label: "Status", width: "w-24" },
  { label: "Actions", width: "w-32" },
]

function PostingsFrame({ children }: { children: ReactNode }) {
  return (
    <TableFrame columns={COLUMNS} tableClassName="min-w-308">
      {children}
    </TableFrame>
  )
}

export function AdminPostingsSkeleton() {
  return (
    <LoadingArea>
      <PostingsFrame>
        <SkeletonRows columns={COLUMNS} />
      </PostingsFrame>
    </LoadingArea>
  )
}

export function PostingStatusFilter({
  status,
  action,
}: {
  status?: JobPostingStatus
  action?: ReactNode
}) {
  return (
    <StatusFilter
      label="Filter postings by status"
      statuses={JOB_POSTING_STATUSES}
      status={status}
      href={(option) => postingsHref(option)}
      statusLabel={jobStatusLabel}
      statusColors={jobStatusColors}
      listId="postings"
      action={action}
    />
  )
}

/*
Uncached, unlike the public jobs pages, so a change shows at once; reads cookies, so it sits inside
<Suspense>
*/
export async function AdminPostings({ page, status }: { page: number; status?: JobPostingStatus }) {
  /*
  The page of postings, and how many applications wait on the admin in each (submitted or
  shortlisted, as the overview's "to review"), by posting id
  */
  const [result, toReview] = await Promise.all([
    authFetch<JobPosting[]>(
      `/job-postings?page=${page}&limit=${PAGE_SIZE}${status ? `&status=${status}` : ""}`,
    ),
    authFetch<Record<string, number>>("/job-postings/to-review"),
  ])

  if (!result.success) {
    return <ApiError error={result} />
  }

  const { data: postings } = result
  const { total, totalPages } = pageTotals(result, PAGE_SIZE)
  // N/A when the counts couldn't be read; a posting missing from them has none
  const reviews = postings.map(({ id }) => (toReview.success ? (toReview.data[id] ?? 0) : null))

  if (postings.length === 0) {
    return (
      <ListEmptyState
        icon={Briefcase}
        noun="postings"
        total={total}
        firstPageHref={postingsHref(status)}
        filtered={status && { message: `No ${jobStatusLabel(status).toLowerCase()} postings.` }}
        empty={{ message: "No job postings yet." }}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <PostingsFrame>
        {postings.map((posting, index) => (
          <TableRow key={posting.id} className="h-12">
            <TableCell className="font-medium">
              <Link
                href={postingApplicationsHref(posting.id)}
                title={posting.title}
                className="underline-offset-4 hover:underline"
              >
                {posting.title}
              </Link>
            </TableCell>
            <TableCell>{ROLE_LABELS[posting.role]}</TableCell>
            <TableCell>{posting.zone.name}</TableCell>
            <TableCell className="tabular-nums">{posting.vacancies}</TableCell>
            <TableCell className="tabular-nums">{formatBdt(posting.applicationFee)}</TableCell>
            <TableCell className="text-muted-foreground tabular-nums">
              {formatDate(posting.deadline)}
            </TableCell>
            {/* Waiting ones open the applications; none is muted */}
            <TableCell className="tabular-nums">
              {reviews[index] === null ? (
                <span className="text-muted-foreground">N/A</span>
              ) : reviews[index] > 0 ? (
                <Link
                  href={postingApplicationsHref(posting.id)}
                  className="font-medium underline underline-offset-4"
                >
                  {reviews[index]}
                </Link>
              ) : (
                <span className="text-muted-foreground">0</span>
              )}
            </TableCell>
            <TableCell>
              <JobStatusBadge status={posting.status} />
            </TableCell>
            {/* The buttons' focus rings need room past the cell */}
            <TableCell className="overflow-visible!">
              <RowActions label={`${posting.title}: actions`}>
                <ActionLink
                  href={`/dashboard/postings/${posting.id}/edit`}
                  label="Edit"
                  icon={<Pencil />}
                />
                {posting.status === "OPEN" ? (
                  <ConfirmDialog
                    trigger="Close"
                    icon={<Lock />}
                    title="Close posting"
                    description="It stops taking applications. Those already in stay, and you can still review them."
                    submit="Close posting"
                    action={setPostingStatusAction.bind(null, posting.id, "CLOSED")}
                  />
                ) : (
                  <ConfirmDialog
                    trigger="Reopen"
                    icon={<LockOpen />}
                    title="Reopen posting"
                    description="It takes applications again until its last day. Past that day, edit it and set a new last day instead."
                    submit="Reopen"
                    action={setPostingStatusAction.bind(null, posting.id, "OPEN")}
                  />
                )}
                <ConfirmDialog
                  trigger="Delete"
                  icon={<Trash2 />}
                  destructive
                  title="Delete posting"
                  description="It leaves every list. Only a posting nobody has applied to can be deleted; close one with applications instead."
                  submit="Delete"
                  action={deletePostingAction.bind(null, posting.id)}
                />
              </RowActions>
            </TableCell>
          </TableRow>
        ))}
      </PostingsFrame>
      <Pagination
        label="Postings pagination"
        page={page}
        totalPages={totalPages}
        href={(target) => postingsHref(status, target)}
        scrollTo="postings"
      />
    </div>
  )
}

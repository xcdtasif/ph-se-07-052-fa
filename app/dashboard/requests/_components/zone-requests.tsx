import { ClipboardList } from "lucide-react"
import type { ReactNode } from "react"

import { ApiError } from "@/components/shared/api-error"
import { ListEmptyState } from "@/components/shared/empty-state"
import { LoadingArea } from "@/components/shared/loading-area"
import { Pagination } from "@/components/shared/pagination"
import {
  RequestStatusBadge,
  requestStatusColors,
  requestStatusLabel,
} from "@/components/shared/request-status-badge"
import { RowActions } from "@/components/shared/row-actions"
import { SkeletonRows } from "@/components/shared/skeleton-rows"
import { StatusFilter } from "@/components/shared/status-filter"
import { TableFrame } from "@/components/shared/table-frame"
import { TableCell, TableRow } from "@/components/ui/table"
import { authFetch } from "@/lib/auth-fetch"
import { zoneRequestsHref } from "@/lib/dashboard"
import { formatBdt, formatDateTime } from "@/lib/format"
import { pageTotals } from "@/lib/pagination"
import { SERVICE_REQUEST_LABELS } from "@/lib/service-requests"
import {
  SERVICE_REQUEST_STATUSES,
  type ReviewServiceRequest,
  type ServiceRequestStatus,
} from "@/lib/types"

import { ApproveRequestDialog, RejectRequestDialog } from "./review-dialogs"

const PAGE_SIZE = 10

/*
Fixed widths that fit each column's widest value ("27 Sept 2026, 23:59", "Customer 01", "New
connection", "Pallabi, Section 6", the Approve and Reject icons); the details take what's left.
Below 67rem the table scrolls sideways
*/
const COLUMNS = [
  { label: "Sent", width: "w-44" },
  { label: "Customer", width: "w-32" },
  { label: "Type", width: "w-36" },
  { label: "Area", width: "w-40" },
  { label: "Details", width: undefined },
  { label: "Status", width: "w-28" },
  { label: "Actions", width: "w-24" },
]

function RequestsFrame({ children }: { children: ReactNode }) {
  return (
    <TableFrame columns={COLUMNS} tableClassName="min-w-268">
      {children}
    </TableFrame>
  )
}

export function ZoneRequestsSkeleton() {
  return (
    <LoadingArea>
      <RequestsFrame>
        <SkeletonRows columns={COLUMNS} />
      </RequestsFrame>
    </LoadingArea>
  )
}

export function RequestStatusFilter({ status }: { status?: ServiceRequestStatus }) {
  return (
    <StatusFilter
      label="Filter requests by status"
      statuses={SERVICE_REQUEST_STATUSES}
      status={status}
      href={(option) => zoneRequestsHref(option)}
      statusLabel={requestStatusLabel}
      statusColors={requestStatusColors}
      listId="requests"
    />
  )
}

/*
What the request is about: the address it's for or the customer's reason, then the meter and fee
once approved, or the reason it was turned down
*/
const detailsOf = (request: ReviewServiceRequest) =>
  [
    request.address ?? request.reason,
    request.meterNumber && `Meter ${request.meterNumber}`,
    request.fee !== null && `Fee ${formatBdt(request.fee)}`,
    request.rejectReason && `Rejected: ${request.rejectReason}`,
  ]
    .filter(Boolean)
    .join(" · ")

// Per-user, uncached: reads cookies, so it sits inside <Suspense>
export async function ZoneRequests({
  page,
  status,
}: {
  page: number
  status?: ServiceRequestStatus
}) {
  const result = await authFetch<ReviewServiceRequest[]>(
    `/service-requests?page=${page}&limit=${PAGE_SIZE}${status ? `&status=${status}` : ""}`,
  )

  if (!result.success) {
    return <ApiError error={result} />
  }

  const { data: requests } = result
  const { total, totalPages } = pageTotals(result, PAGE_SIZE)

  if (requests.length === 0) {
    return (
      <ListEmptyState
        icon={ClipboardList}
        noun="requests"
        total={total}
        firstPageHref={zoneRequestsHref(status)}
        filtered={status && { message: `No ${requestStatusLabel(status).toLowerCase()} requests.` }}
        empty={{ message: "No service requests in your zone yet." }}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <RequestsFrame>
        {requests.map((request) => {
          const details = detailsOf(request)
          const contact = [request.user.email, request.user.phone].filter(Boolean).join(" · ")

          return (
            <TableRow key={request.id} className="h-12">
              <TableCell className="text-muted-foreground tabular-nums">
                {formatDateTime(request.createdAt)}
              </TableCell>
              <TableCell className="font-medium" title={contact}>
                {request.user.name}
              </TableCell>
              <TableCell>{SERVICE_REQUEST_LABELS[request.type]}</TableCell>
              <TableCell title={request.area.name}>{request.area.name}</TableCell>
              <TableCell title={details}>{details || "N/A"}</TableCell>
              <TableCell>
                <RequestStatusBadge status={request.status} />
              </TableCell>
              {/* The buttons' focus rings need room past the cell */}
              <TableCell className="overflow-visible!">
                {request.status === "PENDING" && (
                  <RowActions
                    label={`${SERVICE_REQUEST_LABELS[request.type]}, ${request.area.name}: actions`}
                  >
                    <ApproveRequestDialog request={request} />
                    <RejectRequestDialog request={request} />
                  </RowActions>
                )}
              </TableCell>
            </TableRow>
          )
        })}
      </RequestsFrame>
      <Pagination
        label="Requests pagination"
        page={page}
        totalPages={totalPages}
        href={(target) => zoneRequestsHref(status, target)}
        scrollTo="requests"
      />
    </div>
  )
}

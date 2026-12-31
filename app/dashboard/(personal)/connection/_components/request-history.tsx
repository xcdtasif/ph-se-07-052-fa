import { ClipboardList } from "lucide-react"
import type { ReactNode } from "react"

import { ApiError } from "@/components/shared/api-error"
import { ListEmptyState } from "@/components/shared/empty-state"
import { LoadingArea } from "@/components/shared/loading-area"
import { Pagination } from "@/components/shared/pagination"
import { RequestStatusBadge } from "@/components/shared/request-status-badge"
import { SkeletonText } from "@/components/shared/skeleton-text"
import { Card } from "@/components/ui/card"
import { authFetch } from "@/lib/auth-fetch"
import { connectionHref } from "@/lib/dashboard"
import { formatDateTime } from "@/lib/format"
import { pageTotals } from "@/lib/pagination"
import { isOpenRequest, SERVICE_REQUEST_LABELS } from "@/lib/service-requests"
import type { ServiceRequest } from "@/lib/types"

const PAGE_SIZE = 10

/*
One card with a row per request, left-aligned like the outage rows: the status, the type, then
when it was sent. The open
request has a card of its own above, so it isn't listed here
*/
function HistoryFrame({ children }: { children: ReactNode }) {
  return (
    <Card className="py-0">
      <ol className="divide-y">{children}</ol>
    </Card>
  )
}

// Someone with no connection has rarely asked before, so theirs is the empty list's shape
export function RequestHistorySkeleton({ connected }: { connected: boolean }) {
  if (!connected) {
    return (
      <LoadingArea>
        <div className="empty-state flex flex-col items-center gap-3">
          <span className="skeleton size-8 rounded-lg" />
          <SkeletonText className="w-36" />
        </div>
      </LoadingArea>
    )
  }

  return (
    <LoadingArea>
      <Card className="gap-0 divide-y py-0">
        {[0, 1, 2].map((row) => (
          <div key={row} className="flex flex-col items-start gap-1 px-4 py-3">
            <span className="skeleton h-5 w-20 rounded-full" />
            <SkeletonText className="w-28 text-sm" />
            <SkeletonText className="w-36 text-sm" />
          </div>
        ))}
      </Card>
    </LoadingArea>
  )
}

// Per-user, uncached: reads cookies, so it sits inside <Suspense>
export async function RequestHistory({ page }: { page: number }) {
  const result = await authFetch<ServiceRequest[]>(
    `/service-requests/me?page=${page}&limit=${PAGE_SIZE}`,
  )

  if (!result.success) {
    return <ApiError error={result} />
  }

  const { data } = result
  const { total, totalPages } = pageTotals(result, PAGE_SIZE)
  /*
  An open request is always the newest (there's one at a time), so it can only be page 1's first
  row; dropping it leaves 9 rows there and every other page as it is
  */
  const requests = data.filter((request) => !isOpenRequest(request))
  const hidden = data.length - requests.length

  if (requests.length === 0) {
    return (
      <ListEmptyState
        icon={ClipboardList}
        noun="requests"
        total={total - hidden}
        firstPageHref={connectionHref()}
        empty={{ message: hidden > 0 ? "No other requests yet." : "No requests yet." }}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <HistoryFrame>
        {requests.map((request) => {
          return (
            <li key={request.id} className="flex flex-col items-start gap-1 px-4 py-3">
              <RequestStatusBadge status={request.status} />
              <span className="text-sm font-medium">{SERVICE_REQUEST_LABELS[request.type]}</span>
              <time
                dateTime={request.createdAt}
                className="text-muted-foreground text-sm tabular-nums"
              >
                {formatDateTime(request.createdAt)}
              </time>
            </li>
          )
        })}
      </HistoryFrame>
      <Pagination
        label="Requests pagination"
        page={page}
        totalPages={totalPages}
        href={(target) => connectionHref(target)}
        scrollTo="requests"
      />
    </div>
  )
}

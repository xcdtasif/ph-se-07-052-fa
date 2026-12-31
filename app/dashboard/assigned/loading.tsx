import { LoadingArea } from "@/components/shared/loading-area"
import { outageStatusLabel } from "@/components/shared/outage-status-badge"
import { StatusFilterSkeleton } from "@/components/shared/status-filter"
import { ASSIGNED_STATUSES } from "@/lib/dashboard"

import { AssignedOutagesSkeleton } from "./_components/assigned-outages"

// The page's own skeleton, which it also shows while its data streams in: the filters too, so the
// table stays put when it arrives
export default function Loading() {
  return (
    <LoadingArea className="flex flex-col gap-6">
      <StatusFilterSkeleton statuses={ASSIGNED_STATUSES} statusLabel={outageStatusLabel} />
      <AssignedOutagesSkeleton />
    </LoadingArea>
  )
}

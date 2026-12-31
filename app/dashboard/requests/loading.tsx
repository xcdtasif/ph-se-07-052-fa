import { LoadingArea } from "@/components/shared/loading-area"
import { requestStatusLabel } from "@/components/shared/request-status-badge"
import { StatusFilterSkeleton } from "@/components/shared/status-filter"
import { SERVICE_REQUEST_STATUSES } from "@/lib/types"

import { ZoneRequestsSkeleton } from "./_components/zone-requests"

// The page's own skeleton, which it also shows while its data streams in: the filters too, so the
// table stays put when it arrives
export default function Loading() {
  return (
    <LoadingArea className="flex flex-col gap-6">
      <StatusFilterSkeleton statuses={SERVICE_REQUEST_STATUSES} statusLabel={requestStatusLabel} />
      <ZoneRequestsSkeleton />
    </LoadingArea>
  )
}

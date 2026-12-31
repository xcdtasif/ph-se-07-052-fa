import { applicationStatusLabel } from "@/components/shared/application-status-badge"
import { LoadingArea } from "@/components/shared/loading-area"
import { StatusFilterSkeleton } from "@/components/shared/status-filter"
import { APPLICATION_STATUSES } from "@/lib/types"

import { MyApplicationsSkeleton } from "./_components/my-applications"

// The page's own skeleton, which it also shows while its data streams in: the filters too, so the
// table stays put when it arrives
export default function Loading() {
  return (
    <LoadingArea className="flex flex-col gap-6">
      <StatusFilterSkeleton statuses={APPLICATION_STATUSES} statusLabel={applicationStatusLabel} />
      <MyApplicationsSkeleton />
    </LoadingArea>
  )
}

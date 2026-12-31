import { jobStatusLabel } from "@/components/shared/job-status-badge"
import { LoadingArea } from "@/components/shared/loading-area"
import { StatusFilterSkeleton } from "@/components/shared/status-filter"
import { JOB_POSTING_STATUSES } from "@/lib/types"

import { AdminPostingsSkeleton } from "../_components/admin-postings"

// The page's own skeleton, which it also shows while its data streams in: the filters too, so the
// table stays put when it arrives
export default function Loading() {
  return (
    <LoadingArea className="flex flex-col gap-6">
      <StatusFilterSkeleton
        statuses={JOB_POSTING_STATUSES}
        statusLabel={jobStatusLabel}
        action="Add job posting"
      />
      <AdminPostingsSkeleton />
    </LoadingArea>
  )
}

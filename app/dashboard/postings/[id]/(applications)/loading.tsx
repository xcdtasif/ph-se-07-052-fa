import { applicationStatusLabel } from "@/components/shared/application-status-badge"
import { LoadingArea } from "@/components/shared/loading-area"
import { StatusFilterSkeleton } from "@/components/shared/status-filter"
import { REVIEWABLE_STATUSES } from "@/lib/types"

import {
  PostingApplicationsSkeleton,
  PostingSummarySkeleton,
} from "../../_components/posting-applications"

// The posting's facts, the status pills and its applications
export default function Loading() {
  return (
    <LoadingArea className="flex flex-col gap-6">
      <PostingSummarySkeleton />
      <StatusFilterSkeleton statuses={REVIEWABLE_STATUSES} statusLabel={applicationStatusLabel} />
      <PostingApplicationsSkeleton />
    </LoadingArea>
  )
}

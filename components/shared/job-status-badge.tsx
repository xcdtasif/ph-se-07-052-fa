import { Badge } from "@/components/ui/badge"
import type { JobPostingStatus } from "@/lib/types"

import { PILL_COLORS } from "./pill-colors"

// Taking applications is blue, like other things under way; closed is grey
const STATUSES: Record<JobPostingStatus, { label: string; className: string }> = {
  OPEN: { label: "Open", className: PILL_COLORS.blue },
  CLOSED: { label: "Closed", className: PILL_COLORS.gray },
}

export const jobStatusLabel = (status: JobPostingStatus) => STATUSES[status].label

export const jobStatusColors = (status: JobPostingStatus) => STATUSES[status].className

export function JobStatusBadge({ status }: { status: JobPostingStatus }) {
  return <Badge className={jobStatusColors(status)}>{jobStatusLabel(status)}</Badge>
}

import { Badge } from "@/components/ui/badge"
import type { ApplicationStatus } from "@/lib/types"

import { PILL_COLORS } from "./pill-colors"

// The fee to pay is red (the applicant must act), waiting for review amber, on the shortlist blue,
// hired green, not selected grey
const STATUSES: Record<ApplicationStatus, { label: string; className: string }> = {
  PAYMENT_PENDING: { label: "Waiting for the fee", className: PILL_COLORS.red },
  SUBMITTED: { label: "Submitted", className: PILL_COLORS.amber },
  SHORTLISTED: { label: "Shortlisted", className: PILL_COLORS.blue },
  HIRED: { label: "Hired", className: PILL_COLORS.emerald },
  REJECTED: { label: "Not selected", className: PILL_COLORS.gray },
}

export const applicationStatusLabel = (status: ApplicationStatus) => STATUSES[status].label

export const applicationStatusColors = (status: ApplicationStatus) => STATUSES[status].className

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  return <Badge className={applicationStatusColors(status)}>{applicationStatusLabel(status)}</Badge>
}

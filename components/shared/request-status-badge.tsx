import { Badge } from "@/components/ui/badge"
import type { ServiceRequestStatus } from "@/lib/types"

import { PILL_COLORS } from "./pill-colors"

// Waiting on the Zone Manager is amber, approved (waiting on the fee) blue, done green, turned down
// red (a new request is needed), cancelled by the customer grey
const STATUSES: Record<ServiceRequestStatus, { label: string; className: string }> = {
  PENDING: { label: "Pending", className: PILL_COLORS.amber },
  APPROVED: { label: "Approved", className: PILL_COLORS.blue },
  COMPLETED: { label: "Done", className: PILL_COLORS.emerald },
  REJECTED: { label: "Rejected", className: PILL_COLORS.red },
  CANCELLED: { label: "Cancelled", className: PILL_COLORS.gray },
}

export const requestStatusLabel = (status: ServiceRequestStatus) => STATUSES[status].label

export const requestStatusColors = (status: ServiceRequestStatus) => STATUSES[status].className

export function RequestStatusBadge({ status }: { status: ServiceRequestStatus }) {
  return <Badge className={requestStatusColors(status)}>{requestStatusLabel(status)}</Badge>
}

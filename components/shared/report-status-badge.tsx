import { Badge } from "@/components/ui/badge"
import type { OutageReportStatus } from "@/lib/types"

import { PILL_COLORS } from "./pill-colors"

// Waiting on the Zone Manager is amber; a confirmed outage is blue, as crews are on it
const STATUSES: Record<OutageReportStatus, { label: string; className: string }> = {
  PENDING: { label: "Pending", className: PILL_COLORS.amber },
  LINKED: { label: "Confirmed", className: PILL_COLORS.blue },
  DISMISSED: { label: "Dismissed", className: PILL_COLORS.gray },
}

export const reportStatusLabel = (status: OutageReportStatus) => STATUSES[status].label

export const reportStatusColors = (status: OutageReportStatus) => STATUSES[status].className

export function ReportStatusBadge({ status }: { status: OutageReportStatus }) {
  return <Badge className={reportStatusColors(status)}>{reportStatusLabel(status)}</Badge>
}

import { Badge } from "@/components/ui/badge"
import type { OutageStatus } from "@/lib/types"

import { PILL_COLORS } from "./pill-colors"

/*
The dashboard's short names, in the status page's colours: unassigned is red, waiting on the
technician amber, being fixed blue, restored green
*/
const STATUSES: Record<OutageStatus, { label: string; className: string }> = {
  CONFIRMED: { label: "Unassigned", className: PILL_COLORS.red },
  ASSIGNED: { label: "Assigned", className: PILL_COLORS.amber },
  IN_PROGRESS: { label: "In progress", className: PILL_COLORS.blue },
  RESTORED: { label: "Restored", className: PILL_COLORS.emerald },
}

export const outageStatusLabel = (status: OutageStatus) => STATUSES[status].label

// For visitors, who don't care whether a technician is on it yet: confirmed is just "Confirmed"
export const publicOutageStatusLabel = (status: OutageStatus) =>
  status === "CONFIRMED" ? "Confirmed" : outageStatusLabel(status)

export const outageStatusColors = (status: OutageStatus) => STATUSES[status].className

// `forPublic` names a confirmed outage as visitors see it, on the public list
export function OutageStatusBadge({
  status,
  forPublic,
}: {
  status: OutageStatus
  forPublic?: boolean
}) {
  return (
    <Badge className={outageStatusColors(status)}>
      {forPublic ? publicOutageStatusLabel(status) : outageStatusLabel(status)}
    </Badge>
  )
}

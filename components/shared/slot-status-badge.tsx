import { Badge } from "@/components/ui/badge"
import type { SlotStatus } from "@/lib/types"

import { PILL_COLORS } from "./pill-colors"

// A forecast is amber, a confirmed cut blue (final, not an alarm), a cancelled one (the power
// stays on) grey
const STATUSES: Record<SlotStatus, { label: string; className: string }> = {
  TENTATIVE: { label: "Tentative", className: PILL_COLORS.amber },
  CONFIRMED: { label: "Confirmed", className: PILL_COLORS.blue },
  CANCELLED: { label: "Cancelled", className: PILL_COLORS.gray },
}

export function SlotStatusBadge({ status }: { status: SlotStatus }) {
  return <Badge className={STATUSES[status].className}>{STATUSES[status].label}</Badge>
}

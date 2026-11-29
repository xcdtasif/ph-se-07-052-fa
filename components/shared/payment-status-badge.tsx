import { Badge } from "@/components/ui/badge"
import type { PaymentStatus } from "@/lib/types"

import { PILL_COLORS } from "./pill-colors"

// Waiting for the checkout is amber, paid green; failed (the checkout expired unpaid) is over, so grey
const STATUSES: Record<PaymentStatus, { label: string; className: string }> = {
  PENDING: { label: "Pending", className: PILL_COLORS.amber },
  COMPLETED: { label: "Completed", className: PILL_COLORS.emerald },
  FAILED: { label: "Failed", className: PILL_COLORS.gray },
}

export const paymentStatusLabel = (status: PaymentStatus) => STATUSES[status].label

export const paymentStatusColors = (status: PaymentStatus) => STATUSES[status].className

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <Badge className={paymentStatusColors(status)}>{paymentStatusLabel(status)}</Badge>
}

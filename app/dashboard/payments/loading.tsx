import { LoadingArea } from "@/components/shared/loading-area"
import { paymentStatusLabel } from "@/components/shared/payment-status-badge"
import { StatusFilterSkeleton } from "@/components/shared/status-filter"
import { UrlFiltersSkeleton } from "@/components/shared/url-filters"
import { PAYMENT_STATUSES } from "@/lib/types"

import { ByViewer } from "../_components/viewer"
import { AdminPaymentsSkeleton } from "./_components/admin-payments"
import { MyPaymentsSkeleton } from "./_components/my-payments"

// An admin's search, status and dates over every payment, or a payer's status pills over their own
export default function Loading() {
  return (
    <LoadingArea className="flex flex-col gap-6">
      <ByViewer
        admin={
          <>
            <UrlFiltersSkeleton selects={3} />
            <AdminPaymentsSkeleton />
          </>
        }
        other={
          <>
            <StatusFilterSkeleton statuses={PAYMENT_STATUSES} statusLabel={paymentStatusLabel} />
            <MyPaymentsSkeleton />
          </>
        }
      />
    </LoadingArea>
  )
}

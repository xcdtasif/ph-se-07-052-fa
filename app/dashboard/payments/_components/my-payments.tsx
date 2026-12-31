import { Wallet } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"

import { ApiError } from "@/components/shared/api-error"
import { ClippedWords } from "@/components/shared/clipped-words"
import { ListEmptyState } from "@/components/shared/empty-state"
import { LoadingArea } from "@/components/shared/loading-area"
import { Pagination } from "@/components/shared/pagination"
import { paymentStatusColors, paymentStatusLabel } from "@/components/shared/payment-status-badge"
import { SkeletonRows } from "@/components/shared/skeleton-rows"
import { StatusFilter } from "@/components/shared/status-filter"
import { TableFrame } from "@/components/shared/table-frame"
import { TableCell, TableRow } from "@/components/ui/table"
import { authFetch } from "@/lib/auth-fetch"
import { applicationsHref, paymentsHref } from "@/lib/dashboard"
import { formatDateTime } from "@/lib/format"
import { pageTotals } from "@/lib/pagination"
import { paymentItem } from "@/lib/payments"
import { PAYMENT_STATUSES, type Payment, type PaymentStatus } from "@/lib/types"

import { PaymentCells } from "./payment-cells"

const PAGE_SIZE = 10

/*
Every column but the job is a fixed width that fits its widest value ("27 Sept 2026, 23:59",
"BDT 10,000", "GL-20261127-AF1B0647", "Completed", the Invoice icon) with the cell's padding;
the job takes what's left, at least 16rem ("Meter Technician, Mirpur"). Below 62rem the table
scrolls sideways
*/
const COLUMNS = [
  { label: "Date", width: "w-44" },
  { label: "Job", width: undefined },
  { label: "Amount", width: "w-28" },
  { label: "Invoice number", width: "w-56" },
  { label: "Status", width: "w-32" },
  { label: "Actions", width: "w-24" },
]

function PaymentsFrame({ children }: { children: ReactNode }) {
  return (
    <TableFrame columns={COLUMNS} tableClassName="min-w-248">
      {children}
    </TableFrame>
  )
}

export function MyPaymentsSkeleton() {
  return (
    <LoadingArea>
      <PaymentsFrame>
        <SkeletonRows columns={COLUMNS} />
      </PaymentsFrame>
    </LoadingArea>
  )
}

export function PaymentStatusFilter({ status }: { status?: PaymentStatus }) {
  return (
    <StatusFilter
      label="Filter payments by status"
      statuses={PAYMENT_STATUSES}
      status={status}
      href={(option) => paymentsHref(option)}
      statusLabel={paymentStatusLabel}
      statusColors={paymentStatusColors}
      listId="payments"
    />
  )
}

// Per-user, uncached: reads cookies, so it sits inside <Suspense>
export async function MyPayments({ page, status }: { page: number; status?: PaymentStatus }) {
  const result = await authFetch<Payment[]>(
    `/payments/me?page=${page}&limit=${PAGE_SIZE}${status ? `&status=${status}` : ""}`,
  )

  if (!result.success) {
    return <ApiError error={result} />
  }

  const { data: payments } = result
  const { total, totalPages } = pageTotals(result, PAGE_SIZE)

  if (payments.length === 0) {
    // Past the last page, none with this status, or no payments at all
    return (
      <ListEmptyState
        icon={Wallet}
        noun="payments"
        total={total}
        firstPageHref={paymentsHref(status)}
        filtered={status && { message: `No ${paymentStatusLabel(status).toLowerCase()} payments.` }}
        empty={{
          message: "No payments yet.",
          action: { href: applicationsHref("PAYMENT_PENDING"), label: "View unpaid applications" },
        }}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <PaymentsFrame>
        {payments.map((payment) => {
          const item = paymentItem(payment)

          return (
            <TableRow key={payment.id} className="h-12">
              <TableCell className="text-muted-foreground tabular-nums">
                {formatDateTime(payment.paidAt ?? payment.createdAt)}
              </TableCell>
              <TableCell className="font-medium">
                <Link href={item.href} title={item.title} className="group">
                  <ClippedWords text={item.title} underline />
                </Link>
              </TableCell>
              <PaymentCells payment={payment} />
            </TableRow>
          )
        })}
      </PaymentsFrame>
      <Pagination
        label="Payments pagination"
        page={page}
        totalPages={totalPages}
        href={(target) => paymentsHref(status, target)}
        scrollTo="payments"
      />
    </div>
  )
}

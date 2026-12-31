import { Wallet } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"

import { ApiError } from "@/components/shared/api-error"
import { ListEmptyState, noMatches } from "@/components/shared/empty-state"
import { ListCount, ListCountSkeleton } from "@/components/shared/list-count"
import { LoadingArea } from "@/components/shared/loading-area"
import { Pagination } from "@/components/shared/pagination"
import { SkeletonRows } from "@/components/shared/skeleton-rows"
import { TableFrame } from "@/components/shared/table-frame"
import { TableCell, TableRow } from "@/components/ui/table"
import { authFetch } from "@/lib/auth-fetch"
import { allPaymentsHref, postingApplicationsHref } from "@/lib/dashboard"
import { formatDateTime } from "@/lib/format"
import { pageTotals } from "@/lib/pagination"
import { SERVICE_REQUEST_LABELS } from "@/lib/service-requests"
import type { AdminPayment, PaymentStatus } from "@/lib/types"

import { PaymentCells } from "./payment-cells"

const PAGE_SIZE = 10

export type PaymentFilters = { search?: string; status?: PaymentStatus; from?: string; to?: string }

/*
Fixed widths that fit each column's widest value ("27 Sept 2026, 23:59", "Zone Manager 01",
"BDT 10,000", "GL-20261127-AF1B0647", "Completed", the Invoice icon); what it was for takes
what's left. Below 68rem the table scrolls sideways. The date is when the checkout opened, which
the list is sorted and filtered by; the paid time shows on hover
*/
const COLUMNS = [
  { label: "Started", width: "w-44" },
  { label: "Payer", width: "w-36" },
  { label: "For", width: undefined },
  { label: "Amount", width: "w-28" },
  { label: "Invoice number", width: "w-48" },
  { label: "Status", width: "w-28" },
  { label: "Actions", width: "w-24" },
]

function PaymentsFrame({ children }: { children: ReactNode }) {
  return (
    <TableFrame columns={COLUMNS} tableClassName="min-w-272">
      {children}
    </TableFrame>
  )
}

export function AdminPaymentsSkeleton() {
  return (
    <LoadingArea className="flex flex-col gap-6">
      <ListCountSkeleton />
      <PaymentsFrame>
        <SkeletonRows columns={COLUMNS} />
      </PaymentsFrame>
    </LoadingArea>
  )
}

/*
Who paid and what for: an application's fee shows the job and links to the posting's
applications, a service fee shows the request and its area. `title` says which kind, on hover
*/
const describe = ({ application, serviceRequest }: AdminPayment) => {
  if (application) {
    return {
      payer: { name: application.name, email: application.email },
      label: application.jobPosting.title,
      title: `Application fee: ${application.jobPosting.title}`,
      href: postingApplicationsHref(application.jobPosting.id),
    }
  }

  const label = serviceRequest
    ? `${SERVICE_REQUEST_LABELS[serviceRequest.type]}, ${serviceRequest.area.name}`
    : "N/A"

  return { payer: serviceRequest?.user, label, title: `Service fee: ${label}`, href: undefined }
}

// Every payment, newest first, uncached
export async function AdminPayments({ page, filters }: { page: number; filters: PaymentFilters }) {
  const query = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) })

  for (const [key, value] of Object.entries(filters)) {
    if (value) {
      query.set(key, value)
    }
  }

  const result = await authFetch<AdminPayment[]>(`/admin/payments?${query}`)

  if (!result.success) {
    return <ApiError error={result} />
  }

  const { data: payments } = result
  const { total, totalPages } = pageTotals(result, PAGE_SIZE)
  const filtered = Object.values(filters).some(Boolean)

  if (payments.length === 0) {
    return (
      <ListEmptyState
        icon={Wallet}
        noun="payments"
        total={total}
        firstPageHref={allPaymentsHref(filters)}
        filtered={filtered && noMatches("payments", allPaymentsHref())}
        empty={{ message: "No payments yet." }}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <ListCount
        page={page}
        pageSize={PAGE_SIZE}
        shown={payments.length}
        total={total}
        noun={["payment", "payments"]}
        clearHref={filtered && allPaymentsHref()}
        listId="payments"
      />
      <PaymentsFrame>
        {payments.map((payment) => {
          const { payer, label, title, href } = describe(payment)

          return (
            <TableRow key={payment.id} className="h-12">
              <TableCell
                className="text-muted-foreground tabular-nums"
                title={payment.paidAt ? `Paid ${formatDateTime(payment.paidAt)}` : undefined}
              >
                {formatDateTime(payment.createdAt)}
              </TableCell>
              <TableCell className="font-medium" title={payer?.email}>
                {payer?.name ?? "N/A"}
              </TableCell>
              <TableCell title={title}>
                {href ? (
                  <Link href={href} className="hover:underline">
                    {label}
                  </Link>
                ) : (
                  label
                )}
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
        href={(target) => allPaymentsHref(filters, target)}
        scrollTo="payments"
      />
    </div>
  )
}

import type { Metadata } from "next"
import { Suspense } from "react"
import { z } from "zod"

import { ApiError } from "@/components/shared/api-error"
import { Loader } from "@/components/shared/loader"
import { paymentStatusLabel } from "@/components/shared/payment-status-badge"
import { UrlFilters, type FilterDate, type FilterSelect } from "@/components/shared/url-filters"
import { getCurrentUser } from "@/lib/auth-fetch"
import { isAdmin, parseStatus } from "@/lib/dashboard"
import { parsePage } from "@/lib/pagination"
import { PAYMENT_STATUSES } from "@/lib/types"

import { AdminPayments, type PaymentFilters } from "./_components/admin-payments"
import { MyPayments, PaymentStatusFilter } from "./_components/my-payments"

export const metadata: Metadata = {
  title: "Payments",
}

type Query = Awaited<PageProps<"/dashboard/payments">["searchParams"]>

const SELECTS: FilterSelect[] = [
  {
    name: "status",
    label: "Status",
    items: [
      { label: "All statuses", value: null },
      ...PAYMENT_STATUSES.map((value) => ({ label: paymentStatusLabel(value), value })),
    ],
  },
]

// The days the checkout opened on, in Dhaka
const DATES: FilterDate[] = [
  { name: "from", label: "From" },
  { name: "to", label: "To" },
]

// Mirrors the backend's admin list query; a bad value is dropped, so the rest still apply
const searchSchema = z.string().trim().min(1).max(100).optional().catch(undefined)
const statusSchema = z.enum(PAYMENT_STATUSES).optional().catch(undefined)
const daySchema = z.iso.date().optional().catch(undefined)

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)

// An admin's view: every payment, with who paid, by search text, status and days
function AllPayments({ query }: { query: Query }) {
  const page = parsePage(query.page)
  const from = daySchema.parse(first(query.from))
  const to = daySchema.parse(first(query.to))
  const filters: PaymentFilters = {
    search: searchSchema.parse(first(query.search)),
    status: statusSchema.parse(first(query.status)),
    from,
    // The backend refuses an end before the start, so that end is dropped
    to: from && to && to < from ? undefined : to,
  }

  return (
    <div className="flex flex-col gap-6">
      <UrlFilters
        path="/dashboard/payments"
        listId="payments"
        label="Filter payments"
        placeholder="Payer's name or email, or invoice number"
        selects={SELECTS}
        dates={DATES}
        values={filters}
      />
      {/* A page change jumps here, to the top of the table */}
      <div id="payments" className="jump-target-4">
        <Suspense fallback={<Loader />}>
          <AdminPayments page={page} filters={filters} />
        </Suspense>
      </div>
    </div>
  )
}

// Everyone else's view: their own payments, by status
function OwnPayments({ query }: { query: Query }) {
  const page = parsePage(query.page)
  const status = parseStatus(PAYMENT_STATUSES, query.status)

  return (
    <div className="flex flex-col gap-6">
      <PaymentStatusFilter status={status} />
      {/* A page change jumps here, to the top of the table */}
      <div id="payments" className="jump-target-4">
        <Suspense fallback={<Loader />}>
          <MyPayments page={page} status={status} />
        </Suspense>
      </div>
    </div>
  )
}

/*
Reads the session and the URL, so it renders at request time. A new filter or page keeps the
current rows, faded, until the next ones swap in, so nothing above them moves
*/
async function PaymentsList({
  searchParams,
}: Pick<PageProps<"/dashboard/payments">, "searchParams">) {
  const [query, me] = await Promise.all([searchParams, getCurrentUser()])

  if (!me.success) {
    return <ApiError error={me} />
  }

  return isAdmin(me.data) ? <AllPayments query={query} /> : <OwnPayments query={query} />
}

/*
Like `/dashboard`, one page per role: an admin (who has no payments of their own, as they can't
hold a connection) sees every payment; anyone else sees theirs
*/
export default function PaymentsPage({ searchParams }: PageProps<"/dashboard/payments">) {
  return (
    <section className="flex flex-col gap-6">
      {/* A payer's view or the admin's, which isn't known until the session is */}
      <Suspense fallback={<Loader />}>
        <PaymentsList searchParams={searchParams} />
      </Suspense>
    </section>
  )
}

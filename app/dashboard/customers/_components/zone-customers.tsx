import { Users } from "lucide-react"
import type { ReactNode } from "react"

import { ApiError } from "@/components/shared/api-error"
import { ListEmptyState, noMatches } from "@/components/shared/empty-state"
import { ListCount, ListCountSkeleton } from "@/components/shared/list-count"
import { LoadingArea } from "@/components/shared/loading-area"
import { Pagination } from "@/components/shared/pagination"
import { RowActions } from "@/components/shared/row-actions"
import { SkeletonRows } from "@/components/shared/skeleton-rows"
import { TableFrame } from "@/components/shared/table-frame"
import { TableCell, TableRow } from "@/components/ui/table"
import { authFetch } from "@/lib/auth-fetch"
import { zoneCustomersHref } from "@/lib/dashboard"
import { formatDateTime } from "@/lib/format"
import { pageTotals } from "@/lib/pagination"
import type { Customer } from "@/lib/types"

import { CustomerDialog } from "./customer-dialogs"

const PAGE_SIZE = 10

/*
Fixed widths that fit each column's widest value ("Customer 01", "100000000001", "Pallabi, Section
6", "27 Sept 2026, 23:59", the Edit address and Disconnect icons); the address takes what's
left. Below 65rem the table scrolls sideways
*/
const COLUMNS = [
  { label: "Customer", width: "w-32" },
  { label: "Meter", width: "w-36" },
  { label: "Area", width: "w-40" },
  { label: "Address", width: undefined },
  { label: "Connected", width: "w-44" },
  { label: "Actions", width: "w-24" },
]

function CustomersFrame({ children }: { children: ReactNode }) {
  return (
    <TableFrame columns={COLUMNS} tableClassName="min-w-260">
      {children}
    </TableFrame>
  )
}

export function ZoneCustomersSkeleton() {
  return (
    <LoadingArea className="flex flex-col gap-6">
      <ListCountSkeleton />
      <CustomersFrame>
        <SkeletonRows columns={COLUMNS} />
      </CustomersFrame>
    </LoadingArea>
  )
}

// Per-user, uncached: reads cookies, so it sits inside <Suspense>
export async function ZoneCustomers({
  page,
  search,
  areaId,
}: {
  page: number
  search?: string
  areaId?: string
}) {
  const query = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) })

  if (search) {
    query.set("search", search)
  }

  if (areaId) {
    query.set("areaId", areaId)
  }

  const result = await authFetch<Customer[]>(`/customers?${query}`)

  if (!result.success) {
    return <ApiError error={result} />
  }

  const { data: customers } = result
  const { total, totalPages } = pageTotals(result, PAGE_SIZE)
  const filtered = Boolean(search || areaId)

  if (customers.length === 0) {
    return (
      <ListEmptyState
        icon={Users}
        noun="customers"
        total={total}
        firstPageHref={zoneCustomersHref({ search, areaId })}
        filtered={filtered && noMatches("customers", zoneCustomersHref())}
        empty={{ message: "No customers in your zone yet." }}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <ListCount
        page={page}
        pageSize={PAGE_SIZE}
        shown={customers.length}
        total={total}
        noun={["customer", "customers"]}
        clearHref={filtered && zoneCustomersHref()}
        listId="customers"
      />
      <CustomersFrame>
        {customers.map((customer) => {
          const contact = [customer.user.email, customer.user.phone].filter(Boolean).join(" · ")

          return (
            <TableRow key={customer.id} className="h-12">
              <TableCell className="font-medium" title={contact}>
                {customer.user.name}
              </TableCell>
              <TableCell className="tabular-nums">{customer.meterNumber}</TableCell>
              <TableCell title={customer.area.name}>{customer.area.name}</TableCell>
              <TableCell title={customer.address}>{customer.address}</TableCell>
              <TableCell className="text-muted-foreground tabular-nums">
                {formatDateTime(customer.createdAt)}
              </TableCell>
              {/* The buttons' focus rings need room past the cell */}
              <TableCell className="overflow-visible!">
                <RowActions label={`${customer.user.name}: actions`}>
                  <CustomerDialog customer={customer} kind="address" />
                  <CustomerDialog customer={customer} kind="disconnect" />
                </RowActions>
              </TableCell>
            </TableRow>
          )
        })}
      </CustomersFrame>
      <Pagination
        label="Customers pagination"
        page={page}
        totalPages={totalPages}
        href={(target) => zoneCustomersHref({ search, areaId }, target)}
        scrollTo="customers"
      />
    </div>
  )
}

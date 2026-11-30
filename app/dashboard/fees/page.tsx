import type { Metadata } from "next"
import { Suspense, type ReactNode } from "react"

import { AdminOnly } from "@/components/shared/admin-only"
import { ApiError } from "@/components/shared/api-error"
import { RowActions } from "@/components/shared/row-actions"
import { SkeletonText } from "@/components/shared/skeleton-text"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { authFetch } from "@/lib/auth-fetch"
import { formatBdt, formatDateTime } from "@/lib/format"
import { SERVICE_REQUEST_LABELS } from "@/lib/service-requests"
import type { ServiceFee } from "@/lib/types"

import { FeeDialog } from "./_components/fee-dialog"

export const metadata: Metadata = {
  title: "Service fees",
}

const COLUMNS = ["Request type", "Fee", "Last changed", "Actions"]

function FeesTable({ rows }: { rows: ReactNode }) {
  return (
    <div className="bg-card overflow-hidden rounded-xl border">
      <Table className="min-w-160 table-fixed [&_td]:truncate [&_td]:px-4 [&_th]:px-4">
        <TableHeader className="bg-muted [&_tr]:hover:bg-transparent">
          <TableRow>
            {COLUMNS.map((label) => (
              <TableHead key={label}>{label}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>{rows}</TableBody>
      </Table>
    </div>
  )
}

function FeesSkeleton() {
  return (
    <FeesTable
      rows={Array.from({ length: 3 }, (_, index) => (
        <TableRow key={index} className="h-12 hover:bg-transparent">
          <TableCell>
            <SkeletonText className="w-28" />
          </TableCell>
          <TableCell>
            <SkeletonText className="w-20" />
          </TableCell>
          <TableCell>
            <SkeletonText className="w-32" />
          </TableCell>
          <TableCell>
            <div className="skeleton size-6 rounded-[min(var(--radius-md),10px)]" />
          </TableCell>
        </TableRow>
      ))}
    />
  )
}

/*
Uncached, unlike the public fee list, so the admin sees a change the moment it's saved. Public
data: AdminOnly keeps the page to admins
*/
async function Fees() {
  const result = await authFetch<ServiceFee[]>("/service-fees")

  if (!result.success) {
    return <ApiError error={result} />
  }

  return (
    <FeesTable
      rows={result.data.map((fee) => (
        <TableRow key={fee.type} className="h-12">
          <TableCell className="font-medium">{SERVICE_REQUEST_LABELS[fee.type]}</TableCell>
          <TableCell className="tabular-nums">{formatBdt(fee.amount)}</TableCell>
          <TableCell className="text-muted-foreground tabular-nums">
            {formatDateTime(fee.updatedAt)}
          </TableCell>
          {/* The button's focus ring needs room past the cell */}
          <TableCell className="overflow-visible!">
            <RowActions label={`${SERVICE_REQUEST_LABELS[fee.type]}: actions`}>
              <FeeDialog fee={fee} />
            </RowActions>
          </TableCell>
        </TableRow>
      ))}
    />
  )
}

/*
What a connection, a move and a meter change cost, charged once a Zone Manager approves the
request. Disconnection is free, so it isn't listed. Admins only
*/
export default function FeesPage() {
  return (
    <section className="flex flex-col gap-6">
      <Suspense fallback={<FeesSkeleton />}>
        <AdminOnly>
          <Fees />
        </AdminOnly>
      </Suspense>
    </section>
  )
}

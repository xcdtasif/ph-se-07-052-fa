import { Wrench } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"

import { ApiError } from "@/components/shared/api-error"
import { ClippedWords } from "@/components/shared/clipped-words"
import { ListEmptyState } from "@/components/shared/empty-state"
import { LoadingArea } from "@/components/shared/loading-area"
import {
  OutageStatusBadge,
  outageStatusColors,
  outageStatusLabel,
} from "@/components/shared/outage-status-badge"
import { Pagination } from "@/components/shared/pagination"
import { RowActions } from "@/components/shared/row-actions"
import { SkeletonRows } from "@/components/shared/skeleton-rows"
import { StatusFilter } from "@/components/shared/status-filter"
import { TableFrame } from "@/components/shared/table-frame"
import { TableCell, TableRow } from "@/components/ui/table"
import { authFetch } from "@/lib/auth-fetch"
import { ASSIGNED_STATUSES, assignedHref } from "@/lib/dashboard"
import { formatDateTime } from "@/lib/format"
import { CAUSE_LABELS } from "@/lib/outage-causes"
import { pageTotals } from "@/lib/pagination"
import type { Outage, OutageStatus } from "@/lib/types"

import { OutageStatusDialog } from "./outage-status-dialog"

const PAGE_SIZE = 10

/*
Every column but the areas is a fixed width that fits its widest value ("27 Sept 2026, 23:59",
"Emergency maintenance", "In progress", the Start and Restore icons) with the cell's padding;
the areas take what's left and open the outage's status page. Below 57rem the table scrolls
sideways
*/
const COLUMNS = [
  { label: "Assigned", width: "w-44" },
  { label: "Areas", width: undefined },
  { label: "Cause", width: "w-52" },
  { label: "Status", width: "w-32" },
  { label: "Actions", width: "w-24" },
]

function OutagesFrame({ children }: { children: ReactNode }) {
  return (
    <TableFrame columns={COLUMNS} tableClassName="min-w-228">
      {children}
    </TableFrame>
  )
}

export function AssignedOutagesSkeleton() {
  return (
    <LoadingArea>
      <OutagesFrame>
        <SkeletonRows columns={COLUMNS} />
      </OutagesFrame>
    </LoadingArea>
  )
}

export function AssignedStatusFilter({ status }: { status?: OutageStatus }) {
  return (
    <StatusFilter
      label="Filter outages by status"
      statuses={ASSIGNED_STATUSES}
      status={status}
      href={(option) => assignedHref(option)}
      statusLabel={outageStatusLabel}
      statusColors={outageStatusColors}
      listId="outages"
    />
  )
}

// Per-user, uncached: reads cookies, so it sits inside <Suspense>
export async function AssignedOutages({ page, status }: { page: number; status?: OutageStatus }) {
  const result = await authFetch<Outage[]>(
    `/outages/assigned?page=${page}&limit=${PAGE_SIZE}${status ? `&status=${status}` : ""}`,
  )

  if (!result.success) {
    return <ApiError error={result} />
  }

  const { data: outages } = result
  const { total, totalPages } = pageTotals(result, PAGE_SIZE)

  if (outages.length === 0) {
    // Past the last page, none with this status, or none assigned yet
    return (
      <ListEmptyState
        icon={Wrench}
        noun="outages"
        total={total}
        firstPageHref={assignedHref(status)}
        filtered={status && { message: `No ${outageStatusLabel(status).toLowerCase()} outages.` }}
        empty={{ message: "No outages assigned to you yet. Your Zone Manager assigns them." }}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <OutagesFrame>
        {outages.map((outage) => {
          const areaNames = outage.areas.map(({ name }) => name).join(", ")

          return (
            <TableRow key={outage.id} className="h-12">
              <TableCell className="text-muted-foreground tabular-nums">
                {outage.assignedAt ? formatDateTime(outage.assignedAt) : "N/A"}
              </TableCell>
              <TableCell className="font-medium">
                <Link href={`/outages/${outage.id}`} title={areaNames} className="group">
                  <ClippedWords text={areaNames} underline />
                </Link>
              </TableCell>
              <TableCell>
                {outage.cause ? (
                  CAUSE_LABELS[outage.cause]
                ) : (
                  <span className="text-muted-foreground">Not known yet</span>
                )}
              </TableCell>
              <TableCell>
                <OutageStatusBadge status={outage.status} />
              </TableCell>
              {/* The buttons' focus rings need room past the cell */}
              <TableCell className="overflow-visible!">
                {/* Nothing once restored */}
                {outage.status !== "RESTORED" && (
                  <RowActions label={`${areaNames}: actions`}>
                    {outage.status === "ASSIGNED" && (
                      <OutageStatusDialog outage={outage} step="IN_PROGRESS" />
                    )}
                    <OutageStatusDialog outage={outage} step="RESTORED" />
                  </RowActions>
                )}
              </TableCell>
            </TableRow>
          )
        })}
      </OutagesFrame>
      <Pagination
        label="Outages pagination"
        page={page}
        totalPages={totalPages}
        href={(target) => assignedHref(status, target)}
        scrollTo="outages"
      />
    </div>
  )
}

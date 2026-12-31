import { Zap } from "lucide-react"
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
import { authFetch, getCurrentUser } from "@/lib/auth-fetch"
import { zoneOutagesHref } from "@/lib/dashboard"
import { formatDateTime } from "@/lib/format"
import { getAreas } from "@/lib/grid"
import { CAUSE_LABELS } from "@/lib/outage-causes"
import { pageTotals } from "@/lib/pagination"
import {
  OUTAGE_STATUSES,
  type Employee,
  type Outage,
  type OutageStatus,
  type ZoneOutage,
} from "@/lib/types"

import { AssignDialog } from "./assign-dialog"
import { ConfirmOutageDialog } from "./confirm-outage-dialog"

const PAGE_SIZE = 10

/*
Fixed widths that fit each column's widest value ("27 Sept 2026, 23:59", "Technician 01",
"Emergency maintenance", "In progress", the Reassign icon); the areas take what's left and open
the outage's status page. Below 60rem the table scrolls sideways
*/
const COLUMNS = [
  { label: "Confirmed", width: "w-44" },
  { label: "Areas", width: undefined },
  { label: "Technician", width: "w-40" },
  { label: "Cause", width: "w-52" },
  { label: "Status", width: "w-32" },
  { label: "Actions", width: "w-24" },
]

function OutagesFrame({ children }: { children: ReactNode }) {
  return (
    <TableFrame columns={COLUMNS} tableClassName="min-w-240">
      {children}
    </TableFrame>
  )
}

export function ZoneOutagesSkeleton() {
  return (
    <LoadingArea>
      <OutagesFrame>
        <SkeletonRows columns={COLUMNS} />
      </OutagesFrame>
    </LoadingArea>
  )
}

export function ZoneOutageStatusFilter({
  status,
  action,
}: {
  status?: OutageStatus
  action?: ReactNode
}) {
  return (
    <StatusFilter
      label="Filter outages by status"
      statuses={OUTAGE_STATUSES}
      status={status}
      href={(option) => zoneOutagesHref(option)}
      statusLabel={outageStatusLabel}
      statusColors={outageStatusColors}
      listId="outages"
      action={action}
    />
  )
}

const muted = (text: string) => <span className="text-muted-foreground">{text}</span>

/*
Per-user, uncached: reads cookies, so it sits inside <Suspense>. The zone's outages name their
technician, restored ones too; the zone's technicians are for the Assign dialog
*/
export async function ZoneOutages({ page, status }: { page: number; status?: OutageStatus }) {
  const [result, staff] = await Promise.all([
    authFetch<ZoneOutage[]>(
      `/outages/zone?page=${page}&limit=${PAGE_SIZE}${status ? `&status=${status}` : ""}`,
    ),
    authFetch<Employee[]>("/employees?role=TECHNICIAN&limit=50"),
  ])

  if (!result.success) {
    return <ApiError error={result} />
  }

  if (!staff.success) {
    return <ApiError error={staff} />
  }

  const technicians = staff.data
  const { data: outages } = result
  const { total, totalPages } = pageTotals(result, PAGE_SIZE)

  if (outages.length === 0) {
    return (
      <ListEmptyState
        icon={Zap}
        noun="outages"
        total={total}
        firstPageHref={zoneOutagesHref(status)}
        filtered={status && { message: `No ${outageStatusLabel(status).toLowerCase()} outages.` }}
        empty={{ message: "No outages in your zone yet." }}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <OutagesFrame>
        {outages.map((outage) => {
          const areaNames = outage.areas.map(({ name }) => name).join(", ")
          const canAssign = outage.status === "CONFIRMED" || outage.status === "ASSIGNED"

          return (
            <TableRow key={outage.id} className="h-12">
              <TableCell className="text-muted-foreground tabular-nums">
                {formatDateTime(outage.confirmedAt)}
              </TableCell>
              <TableCell className="font-medium">
                <Link href={`/outages/${outage.id}`} title={areaNames} className="group">
                  <ClippedWords text={areaNames} underline />
                </Link>
              </TableCell>
              <TableCell>{outage.technician?.name ?? muted("Not assigned")}</TableCell>
              <TableCell>
                {outage.cause ? CAUSE_LABELS[outage.cause] : muted("Not known yet")}
              </TableCell>
              <TableCell>
                <OutageStatusBadge status={outage.status} />
              </TableCell>
              {/* The button's focus ring needs room past the cell */}
              <TableCell className="overflow-visible!">
                {canAssign && (
                  <RowActions label={`${areaNames}: actions`}>
                    <AssignDialog outage={outage} areaNames={areaNames} technicians={technicians} />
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
        href={(target) => zoneOutagesHref(status, target)}
        scrollTo="outages"
      />
    </div>
  )
}

// Not restored yet: an area in one of these can't be in a new outage
const ACTIVE_STATUSES = ["CONFIRMED", "ASSIGNED", "IN_PROGRESS"] as const satisfies OutageStatus[]

/*
The status row's Confirm outage button, with the zone's areas and those in an active outage. Nothing
for anyone but a Zone Manager, whose list below shows the refusal
*/
export async function ConfirmOutageAction() {
  const me = await getCurrentUser()
  const zoneId = me.success && me.data.employee?.role === "ZONE_MANAGER" && me.data.employee.zoneId

  if (!zoneId) {
    return null
  }

  const [areas, ...active] = await Promise.all([
    getAreas(),
    ...ACTIVE_STATUSES.map((status) =>
      authFetch<Outage[]>(`/outages?zoneId=${zoneId}&status=${status}&limit=50`),
    ),
  ])

  if (!areas.success) {
    return null
  }

  const busyAreaIds = active.flatMap((result) =>
    result.success ? result.data.flatMap((outage) => outage.areas.map((area) => area.id)) : [],
  )

  return (
    <ConfirmOutageDialog
      areas={areas.data.filter((area) => area.feeder.zone.id === zoneId)}
      busyAreaIds={busyAreaIds}
    />
  )
}

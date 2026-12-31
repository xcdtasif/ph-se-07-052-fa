import { ScrollText } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"

import { ApiError } from "@/components/shared/api-error"
import { applicationStatusLabel } from "@/components/shared/application-status-badge"
import { ListEmptyState, noMatches } from "@/components/shared/empty-state"
import { ListCount, ListCountSkeleton } from "@/components/shared/list-count"
import { LoadingArea } from "@/components/shared/loading-area"
import { outageStatusLabel } from "@/components/shared/outage-status-badge"
import { Pagination } from "@/components/shared/pagination"
import { paymentStatusLabel } from "@/components/shared/payment-status-badge"
import { reportStatusLabel } from "@/components/shared/report-status-badge"
import { requestStatusLabel } from "@/components/shared/request-status-badge"
import { SkeletonRows } from "@/components/shared/skeleton-rows"
import { TableFrame } from "@/components/shared/table-frame"
import { buttonVariants } from "@/components/ui/button"
import { TableCell, TableRow } from "@/components/ui/table"
import { authFetch } from "@/lib/auth-fetch"
import { auditLogsHref, type AuditLogFilters } from "@/lib/dashboard"
import { clip, formatBdt, formatDate, formatDateTime } from "@/lib/format"
import { CAUSE_LABELS } from "@/lib/outage-causes"
import { pageTotals } from "@/lib/pagination"
import { ROLE_LABELS } from "@/lib/roles"
import { SERVICE_REQUEST_LABELS } from "@/lib/service-requests"
import type {
  ApplicationStatus,
  AuditEntityType,
  AuditLog,
  EmployeeRole,
  OutageCause,
  OutageReportStatus,
  OutageStatus,
  PaymentStatus,
  ServiceRequestStatus,
  ServiceRequestType,
} from "@/lib/types"
import { cn } from "@/lib/utils"

const PAGE_SIZE = 20

// "OUTAGE_STATUS_CHANGED" as "Outage status changed", for the actions and record types
export const sentenceCase = (value: string) =>
  value.charAt(0) + value.slice(1).toLowerCase().replaceAll("_", " ")

/*
Fixed widths that fit each column's widest value ("27 Sept 2026, 23:59", "Zone Manager 01",
"Application status changed", "Service request 1a2b3c4d"); the changes take what's left and wrap,
so a row grows rather than hiding one. Below 68rem the table scrolls sideways
*/
const COLUMNS = [
  { label: "Time", width: "w-44" },
  { label: "Who", width: "w-36" },
  { label: "Action", width: "w-56" },
  { label: "Record", width: "w-48" },
  { label: "Changes", width: undefined },
]

function LogsFrame({ children }: { children: ReactNode }) {
  return (
    <TableFrame columns={COLUMNS} tableClassName="min-w-272" wrap>
      {children}
    </TableFrame>
  )
}

export function AuditLogsSkeleton() {
  return (
    <LoadingArea className="flex flex-col gap-6">
      <ListCountSkeleton />
      <LogsFrame>
        <SkeletonRows columns={COLUMNS} />
      </LogsFrame>
    </LoadingArea>
  )
}

// A record's id, short; the full id is on hover, and the record's history is a click away
const shortId = (id: string) => id.slice(0, 8)

/*
A changed field's name: "invoiceNumber" as "invoice number", without the "Id" or "At" that says
how it's stored ("technicianId" as "technician", "areaIds" as "areas", "deletedAt" as "deleted")
*/
const fieldLabel = (key: string) =>
  key
    .replace(/Ids$/, "s")
    .replace(/(Id|At)$/, "")
    .replace(/^is(?=[A-Z])/, "")
    .replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`)
    .trim()
    .toLowerCase()

// A status by the record it belongs to, as its badge names it
const statusLabel = (entityType: AuditEntityType, status: string) => {
  switch (entityType) {
    case "OUTAGE":
      return outageStatusLabel(status as OutageStatus)
    case "PAYMENT":
      return paymentStatusLabel(status as PaymentStatus)
    case "APPLICATION":
      return applicationStatusLabel(status as ApplicationStatus)
    case "SERVICE_REQUEST":
      return requestStatusLabel(status as ServiceRequestStatus)
    case "OUTAGE_REPORT":
      return reportStatusLabel(status as OutageReportStatus)
    default:
      return sentenceCase(status)
  }
}

// One value as the rest of the dashboard shows it; an id short, a list of ids as its count
const formatValue = (entityType: AuditEntityType, key: string, value: unknown): ReactNode => {
  if (value === null || value === undefined) {
    return "N/A"
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No"
  }

  if (Array.isArray(value)) {
    return String(value.length)
  }

  if (typeof value === "number") {
    return key === "amount" || key === "fee" || key === "applicationFee"
      ? formatBdt(value)
      : String(value)
  }

  if (typeof value !== "string") {
    return JSON.stringify(value)
  }

  if (key.endsWith("At")) {
    return formatDateTime(value)
  }

  if (key.endsWith("Id")) {
    return (
      <span className="font-mono text-xs" title={value}>
        {shortId(value)}
      </span>
    )
  }

  switch (key) {
    case "deadline":
      return formatDate(value)
    // A posting's description can run to pages; the whole of it is on hover
    case "description":
      return <span title={value}>{clip(value, 80)}</span>
    case "status":
      return statusLabel(entityType, value)
    case "cause":
      return CAUSE_LABELS[value as OutageCause] ?? value
    case "role":
      return ROLE_LABELS[value as EmployeeRole] ?? value
    case "type":
      return SERVICE_REQUEST_LABELS[value as ServiceRequestType] ?? value
    default:
      return value
  }
}

/*
Each field the entry names, one per line: "status: Assigned → In progress" when it changed, the
value alone when only one side has it or it stayed the same (a fee's type)
*/
function Changes({ log }: { log: AuditLog }) {
  const before = log.before ?? {}
  const after = log.after ?? {}
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])]

  if (keys.length === 0) {
    return <span className="text-muted-foreground">N/A</span>
  }

  return (
    <ul className="flex flex-col gap-1">
      {keys.map((key) => {
        const hasBefore = key in before
        const hasAfter = key in after
        const changed =
          hasBefore && hasAfter && JSON.stringify(before[key]) !== JSON.stringify(after[key])

        return (
          <li key={key} className="break-words whitespace-normal">
            <span className="text-muted-foreground">{fieldLabel(key)}: </span>
            {changed ? (
              <>
                {formatValue(log.entityType, key, before[key])}
                <span className="text-muted-foreground"> → </span>
                {formatValue(log.entityType, key, after[key])}
              </>
            ) : (
              formatValue(log.entityType, key, hasAfter ? after[key] : before[key])
            )}
          </li>
        )
      })}
    </ul>
  )
}

const outlineButton = buttonVariants({ variant: "outline", size: "sm", className: "text-sm" })

/*
Says when the list is one person's actions or one record's history, named from its entries, with
a link back to everyone's (the other filters stay)
*/
function Narrowed({ filters, first }: { filters: AuditLogFilters; first?: AuditLog }) {
  const { actorId, entityId } = filters

  if (!actorId && !entityId) {
    return null
  }

  const parts = [
    actorId && `actions by ${first?.actor?.name ?? "one person"}`,
    entityId &&
      `the history of ${first ? sentenceCase(first.entityType).toLowerCase() : "record"} ${shortId(entityId)}`,
  ].filter(Boolean)

  return (
    <div className="bg-muted flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg px-4 py-2 text-sm">
      <p>Showing only {parts.join(", ")}.</p>
      <Link
        href={auditLogsHref({ ...filters, actorId: undefined, entityId: undefined })}
        className={cn(outlineButton, "ml-auto")}
      >
        Show all
      </Link>
    </div>
  )
}

/*
The audit log, newest first, uncached. A person's name lists their actions; a record's id lists
its history
*/
export async function AuditLogs({ page, filters }: { page: number; filters: AuditLogFilters }) {
  const query = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) })

  for (const [key, value] of Object.entries(filters)) {
    if (value) {
      query.set(key, value)
    }
  }

  const result = await authFetch<AuditLog[]>(`/admin/audit-logs?${query}`)

  if (!result.success) {
    return <ApiError error={result} />
  }

  const { data: logs } = result
  const { total, totalPages } = pageTotals(result, PAGE_SIZE)
  const filtered = Object.values(filters).some(Boolean)

  if (logs.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        <Narrowed filters={filters} />
        <ListEmptyState
          icon={ScrollText}
          noun="entries"
          total={total}
          firstPageHref={auditLogsHref(filters)}
          filtered={filtered && noMatches("entries", auditLogsHref())}
          empty={{ message: "Nothing has been logged yet." }}
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <Narrowed filters={filters} first={logs[0]} />
      <ListCount
        page={page}
        pageSize={PAGE_SIZE}
        shown={logs.length}
        total={total}
        noun={["entry", "entries"]}
        clearHref={filtered && auditLogsHref()}
        listId="logs"
      />
      <LogsFrame>
        {logs.map((log) => (
          <TableRow key={log.id}>
            <TableCell className="text-muted-foreground truncate tabular-nums">
              {formatDateTime(log.createdAt)}
            </TableCell>
            <TableCell className="truncate font-medium" title={log.actor?.email}>
              {log.actor ? (
                <Link href={auditLogsHref({ actorId: log.actor.id })} className="hover:underline">
                  {log.actor.name}
                </Link>
              ) : (
                // Stripe's webhook, or a paid request applied
                <span className="text-muted-foreground font-normal">System</span>
              )}
            </TableCell>
            <TableCell className="truncate">{sentenceCase(log.action)}</TableCell>
            <TableCell className="truncate" title={log.entityId}>
              <Link href={auditLogsHref({ entityId: log.entityId })} className="hover:underline">
                {sentenceCase(log.entityType)}{" "}
                <span className="font-mono text-xs">{shortId(log.entityId)}</span>
              </Link>
            </TableCell>
            <TableCell>
              <Changes log={log} />
            </TableCell>
          </TableRow>
        ))}
      </LogsFrame>
      <Pagination
        label="Audit log pagination"
        page={page}
        totalPages={totalPages}
        href={(target) => auditLogsHref(filters, target)}
        scrollTo="logs"
      />
    </div>
  )
}

import { Zap } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { Suspense, type ReactNode } from "react"
import { z } from "zod"

import { ApiError } from "@/components/shared/api-error"
import { ClippedWords } from "@/components/shared/clipped-words"
import { ListEmptyState, noMatches } from "@/components/shared/empty-state"
import { LoadingArea } from "@/components/shared/loading-area"
import { OutageRows, OutageRowsSkeleton } from "@/components/shared/outage-rows"
import {
  OutageStatusBadge,
  outageStatusColors,
  publicOutageStatusLabel,
} from "@/components/shared/outage-status-badge"
import { PageHeader } from "@/components/shared/page-header"
import { Pagination } from "@/components/shared/pagination"
import { SkeletonRows } from "@/components/shared/skeleton-rows"
import { StatusFilter, StatusFilterSkeleton } from "@/components/shared/status-filter"
import { TableFrame } from "@/components/shared/table-frame"
import { UrlFilters, UrlFiltersSkeleton } from "@/components/shared/url-filters"
import { TableCell, TableRow } from "@/components/ui/table"
import { parseStatus, queryHref } from "@/lib/dashboard"
import { formatDateTime } from "@/lib/format"
import { getZones } from "@/lib/grid"
import { CAUSE_LABELS } from "@/lib/outage-causes"
import { getOutages, OUTAGES_PAGE_SIZE, type OutageFilters } from "@/lib/outages"
import { parsePage, pageTotals } from "@/lib/pagination"
import { OUTAGE_STATUSES } from "@/lib/types"

export const metadata: Metadata = {
  title: "Outages",
  description:
    "Power outages in GridLine's zones and where each repair stands, from confirmed to restored.",
}

const zoneIdSchema = z.uuid().optional().catch(undefined)

const outagesHref = ({ status, zoneId }: Omit<OutageFilters, "page">, page = 1) =>
  queryHref("/outages", { status, zoneId }, page)

/*
Fixed widths that fit each column's widest value ("27 Sept 2026, 23:59", "Dhanmondi",
"Emergency maintenance", "In progress"); the areas take what's left and open the outage's status
page. From lg only: narrower, the content is under the table's 52rem, so OutageRows stand in
*/
const COLUMNS = [
  { label: "Confirmed", width: "w-44" },
  { label: "Areas", width: undefined },
  { label: "Zone", width: "w-32" },
  { label: "Cause", width: "w-52" },
  { label: "Status", width: "w-32" },
]

function OutagesFrame({ children }: { children: ReactNode }) {
  return (
    <TableFrame columns={COLUMNS} className="hidden lg:block" tableClassName="min-w-208">
      {children}
    </TableFrame>
  )
}

function OutagesTableSkeleton() {
  return (
    <LoadingArea>
      <OutagesFrame>
        <SkeletonRows columns={COLUMNS} />
      </OutagesFrame>
      <OutageRowsSkeleton count={6} className="lg:hidden" />
    </LoadingArea>
  )
}

const muted = (text: string) => <span className="text-muted-foreground">{text}</span>

// One page of outages, newest first, each opening its status page
async function OutagesTable({ filters }: { filters: OutageFilters }) {
  const result = await getOutages(filters)

  if (!result.success) {
    return <ApiError error={result} />
  }

  const { data: outages } = result
  const { total, totalPages } = pageTotals(result, OUTAGES_PAGE_SIZE)

  if (outages.length === 0) {
    return (
      <ListEmptyState
        icon={Zap}
        noun="outages"
        total={total}
        firstPageHref={outagesHref(filters)}
        filtered={
          Boolean(filters.status || filters.zoneId) && noMatches("outages", outagesHref({}))
        }
        empty={{ message: "No outages so far." }}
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
                {formatDateTime(outage.confirmedAt)}
              </TableCell>
              <TableCell className="font-medium">
                <Link href={`/outages/${outage.id}`} title={areaNames} className="group">
                  <ClippedWords text={areaNames} underline />
                </Link>
              </TableCell>
              <TableCell>{outage.zone.name}</TableCell>
              <TableCell>
                {outage.cause ? CAUSE_LABELS[outage.cause] : muted("Not known yet")}
              </TableCell>
              <TableCell>
                <OutageStatusBadge status={outage.status} forPublic />
              </TableCell>
            </TableRow>
          )
        })}
      </OutagesFrame>
      {/* Narrower than lg, the content is under the table's 52rem: stacked rows instead */}
      <OutageRows outages={outages} className="lg:hidden" />
      <Pagination
        label="Outages pagination"
        page={filters.page}
        totalPages={totalPages}
        href={(target) => outagesHref(filters, target)}
        scrollTo="outages"
      />
    </div>
  )
}

/*
Reads the URL, so it renders at request time. The zone picker and the status pills each keep the
other's choice; a change keeps the current rows, faded, until the next ones swap in
*/
async function OutagesView({ searchParams }: Pick<PageProps<"/outages">, "searchParams">) {
  const [query, zones] = await Promise.all([searchParams, getZones()])
  const status = parseStatus(OUTAGE_STATUSES, query.status)
  const zoneId = zoneIdSchema.parse(Array.isArray(query.zoneId) ? query.zoneId[0] : query.zoneId)
  const filters = { status, zoneId, page: parsePage(query.page) }

  if (!zones.success) {
    return <ApiError error={zones} />
  }

  return (
    <div className="flex flex-col gap-6">
      {/* The zone above the status pills, on every screen */}
      <UrlFilters
        path="/outages"
        listId="outages"
        label="Filter outages"
        selects={[
          {
            name: "zoneId",
            label: "Zone",
            items: [
              { label: "All zones", value: null },
              ...zones.data.map(({ id, name }) => ({ label: name, value: id })),
            ],
          },
        ]}
        values={{ zoneId, status }}
      />
      <StatusFilter
        label="Filter outages by status"
        statuses={OUTAGE_STATUSES}
        status={status}
        href={(option) => outagesHref({ status: option, zoneId })}
        statusLabel={publicOutageStatusLabel}
        statusColors={outageStatusColors}
        listId="outages"
      />
      {/* A page change jumps here, to the top of the table */}
      <div id="outages" className="jump-target-4">
        <Suspense fallback={<OutagesTableSkeleton />}>
          <OutagesTable filters={filters} />
        </Suspense>
      </div>
    </div>
  )
}

/*
Public: every outage the Zone Managers have confirmed, newest first, by zone and status. Each
opens its status page; staff and customer details never show here
*/
export default function OutagesPage({ searchParams }: PageProps<"/outages">) {
  return (
    <section className="flex flex-col gap-6">
      <PageHeader title="Outages" />
      <Suspense
        fallback={
          <div className="flex flex-col gap-6" aria-hidden="true">
            <UrlFiltersSkeleton selects={1} search={false} />
            <StatusFilterSkeleton
              statuses={OUTAGE_STATUSES}
              statusLabel={publicOutageStatusLabel}
            />
            <OutagesTableSkeleton />
          </div>
        }
      >
        <OutagesView searchParams={searchParams} />
      </Suspense>
    </section>
  )
}

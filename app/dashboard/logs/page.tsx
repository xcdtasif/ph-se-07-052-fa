import type { Metadata } from "next"
import { Suspense } from "react"
import { z } from "zod"

import { AdminOnly } from "@/components/shared/admin-only"
import { Loader } from "@/components/shared/loader"
import {
  UrlFilters,
  UrlFiltersSkeleton,
  type FilterDate,
  type FilterSelect,
} from "@/components/shared/url-filters"
import type { AuditLogFilters } from "@/lib/dashboard"
import { parsePage } from "@/lib/pagination"
import { AUDIT_ACTIONS, AUDIT_ENTITY_TYPES } from "@/lib/types"

import { AuditLogs, sentenceCase } from "./_components/audit-logs"

export const metadata: Metadata = {
  title: "Audit log",
}

const SELECTS: FilterSelect[] = [
  {
    name: "action",
    label: "Action",
    items: [
      { label: "All actions", value: null },
      ...AUDIT_ACTIONS.map((value) => ({ label: sentenceCase(value), value })),
    ],
  },
  {
    name: "entityType",
    label: "Record",
    items: [
      { label: "All records", value: null },
      ...AUDIT_ENTITY_TYPES.map((value) => ({ label: sentenceCase(value), value })),
    ],
  },
]

// The days the actions happened on, in Dhaka
const DATES: FilterDate[] = [
  { name: "from", label: "From" },
  { name: "to", label: "To" },
]

// Mirrors the backend's query; a bad value is dropped, so the rest still apply
const actionSchema = z.enum(AUDIT_ACTIONS).optional().catch(undefined)
const entityTypeSchema = z.enum(AUDIT_ENTITY_TYPES).optional().catch(undefined)
const daySchema = z.iso.date().optional().catch(undefined)
const idSchema = z.uuid().optional().catch(undefined)

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)

/*
Reads the URL, so it renders at request time; a new filter or page fades the current rows. A
person's actions (`actorId`) and a record's history (`entityId`) come from the table's links, and
the pickers keep them
*/
async function LogsList({ searchParams }: Pick<PageProps<"/dashboard/logs">, "searchParams">) {
  const query = await searchParams
  const page = parsePage(query.page)
  const from = daySchema.parse(first(query.from))
  const to = daySchema.parse(first(query.to))
  const filters: AuditLogFilters = {
    action: actionSchema.parse(first(query.action)),
    entityType: entityTypeSchema.parse(first(query.entityType)),
    from,
    // The backend refuses an end before the start, so that end is dropped
    to: from && to && to < from ? undefined : to,
    actorId: idSchema.parse(first(query.actorId)),
    entityId: idSchema.parse(first(query.entityId)),
  }

  return (
    <div className="flex flex-col gap-6">
      <UrlFilters
        path="/dashboard/logs"
        listId="logs"
        label="Filter the audit log"
        selects={SELECTS}
        dates={DATES}
        values={filters}
      />
      {/* A page change jumps here, to the top of the table */}
      <div id="logs" className="jump-target-4">
        <Suspense fallback={<Loader />}>
          <AuditLogs page={page} filters={filters} />
        </Suspense>
      </div>
    </div>
  )
}

// The first load: the filters' box too, so the table doesn't move down when it arrives
function LogsPageSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden="true">
      <UrlFiltersSkeleton selects={4} search={false} />
      <Loader />
    </div>
  )
}

/*
Every critical action, who took it and what it changed, newest first. Admins only; the filters
render before the list, so anyone else gets the refusal up front
*/
export default function LogsPage({ searchParams }: PageProps<"/dashboard/logs">) {
  return (
    <section className="flex flex-col gap-6">
      <Suspense fallback={<LogsPageSkeleton />}>
        <AdminOnly>
          <LogsList searchParams={searchParams} />
        </AdminOnly>
      </Suspense>
    </section>
  )
}

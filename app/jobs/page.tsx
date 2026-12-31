import { Briefcase } from "lucide-react"
import type { Metadata } from "next"
import { Suspense } from "react"

import { ApiError } from "@/components/shared/api-error"
import { EmployeeRedirect } from "@/components/shared/employee-redirect"
import { ListEmptyState, noMatches } from "@/components/shared/empty-state"
import { JobGrid } from "@/components/shared/job-grid"
import { ListCount } from "@/components/shared/list-count"
import { Loader } from "@/components/shared/loader"
import { PageHeader } from "@/components/shared/page-header"
import { Pagination } from "@/components/shared/pagination"
import { UrlFilters, type FilterSelect } from "@/components/shared/url-filters"
import { getZones } from "@/lib/grid"
import { getJobPostings } from "@/lib/jobs"
import { pageTotals } from "@/lib/pagination"
import { ROLE_LABELS } from "@/lib/roles"
import type { Zone } from "@/lib/types"

import { JobsViewSkeleton } from "./_components/jobs-skeleton"
import {
  DEFAULT_SORT,
  DEFAULT_STATUS,
  hasActiveFilters,
  PAGE_SIZE,
  parseFilters,
  POSTING_ROLES,
  SORT_OPTIONS,
  STATUS_OPTIONS,
  toBackendQuery,
  toQueryString,
  type JobFilters,
} from "./_schemas/job-filters"

export const metadata: Metadata = {
  title: "Jobs",
  description:
    "Open Technician and Zone Manager positions at GridLine. Apply online by the deadline.",
}

const jobsHref = (filters: JobFilters) => {
  const query = toQueryString(filters)

  return query ? `/jobs?${query}` : "/jobs"
}

// A default has a null value, so it stays out of the URL
const withDefault = (options: readonly { value: string; label: string }[], byDefault: string) =>
  options.map(({ value, label }) => ({ label, value: value === byDefault ? null : value }))

const filterSelects = (zones: Zone[]): FilterSelect[] => [
  {
    name: "zoneId",
    label: "Zone",
    items: [
      { label: "All zones", value: null },
      ...zones.map(({ id, name }) => ({ label: name, value: id })),
    ],
  },
  {
    name: "role",
    label: "Role",
    items: [
      { label: "All roles", value: null },
      ...POSTING_ROLES.map((role) => ({ label: ROLE_LABELS[role], value: role })),
    ],
  },
  { name: "status", label: "Status", items: withDefault(STATUS_OPTIONS, DEFAULT_STATUS) },
  { name: "sort", label: "Sort by", items: withDefault(SORT_OPTIONS, DEFAULT_SORT) },
]

async function JobResults({ filters }: { filters: JobFilters }) {
  const result = await getJobPostings(toBackendQuery(filters))

  if (!result.success) {
    return <ApiError error={result} />
  }

  const { data: postings } = result
  const { total, totalPages } = pageTotals(result, PAGE_SIZE)

  if (postings.length === 0) {
    return (
      <ListEmptyState
        icon={Briefcase}
        noun="jobs"
        total={total}
        firstPageHref={jobsHref({ ...filters, page: 1 })}
        filtered={hasActiveFilters(filters) && noMatches("jobs", "/jobs")}
        empty={{ message: "No open jobs right now. Check back soon." }}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <ListCount
        page={filters.page}
        pageSize={PAGE_SIZE}
        shown={postings.length}
        total={total}
        noun={["job", "jobs"]}
        clearHref={hasActiveFilters(filters) && "/jobs"}
        listId="results"
      />
      {/* A page change jumps here, to the first card, past the count above */}
      <div id="results" className="jump-target-6 flex flex-col gap-6">
        <JobGrid postings={postings} />
        <Pagination
          label="Jobs pagination"
          page={filters.page}
          totalPages={totalPages}
          href={(page) => jobsHref({ ...filters, page })}
          scrollTo="results"
        />
      </div>
    </div>
  )
}

// Reads the URL, so it renders at request time behind the Suspense boundary below
async function JobsView({ searchParams }: Pick<PageProps<"/jobs">, "searchParams">) {
  const filters = parseFilters(await searchParams)
  const { search, zoneId, role, status, sort } = filters
  const zones = await getZones()

  // The filters need the zones, so the error replaces both; the heading stays
  if (!zones.success) {
    return <ApiError error={zones} />
  }

  return (
    <>
      <UrlFilters
        path="/jobs"
        listId="results"
        label="Filter jobs"
        placeholder="Title or description"
        selects={filterSelects(zones.data)}
        values={{
          search,
          zoneId,
          role,
          status: status === DEFAULT_STATUS ? undefined : status,
          sort: sort === DEFAULT_SORT ? undefined : sort,
        }}
      />
      {/*
      A filter or page change keeps the current cards, faded, until the new results swap in (a
      transition), so nothing above them moves
      */}
      <section aria-label="Results">
        <Suspense fallback={<Loader />}>
          <JobResults filters={filters} />
        </Suspense>
      </section>
    </>
  )
}

export default function JobsPage({ searchParams }: PageProps<"/jobs">) {
  return (
    <section className="flex flex-col gap-6">
      <Suspense>
        <EmployeeRedirect />
      </Suspense>
      <PageHeader title="Jobs" />
      <Suspense fallback={<JobsViewSkeleton />}>
        <JobsView searchParams={searchParams} />
      </Suspense>
    </section>
  )
}

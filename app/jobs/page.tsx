import { Briefcase } from "lucide-react"
import type { Metadata } from "next"
import { Suspense } from "react"

import { ApiError } from "@/components/shared/api-error"
import { EmployeeRedirect } from "@/components/shared/employee-redirect"
import { ListEmptyState, noMatches } from "@/components/shared/empty-state"
import { JobGrid } from "@/components/shared/job-grid"
import { Loader } from "@/components/shared/loader"
import { PageHeader } from "@/components/shared/page-header"
import { Pagination } from "@/components/shared/pagination"
import { getZones } from "@/lib/grid"
import { getJobPostings } from "@/lib/jobs"
import { pageTotals } from "@/lib/pagination"

import { JobFiltersForm } from "./_components/job-filters-form"
import { JobsViewSkeleton } from "./_components/jobs-skeleton"
import {
  hasActiveFilters,
  PAGE_SIZE,
  parseFilters,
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

  const first = (filters.page - 1) * PAGE_SIZE + 1
  const last = first + postings.length - 1

  return (
    <div className="flex flex-col gap-6">
      <p role="status" className="text-muted-foreground text-sm">
        Showing {first}–{last} of {total} {total === 1 ? "job" : "jobs"}
      </p>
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
  const zones = await getZones()

  // The filters need the zones, so the error replaces both; the heading stays
  if (!zones.success) {
    return <ApiError error={zones} />
  }

  return (
    <>
      <JobFiltersForm zones={zones.data} filters={filters} />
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

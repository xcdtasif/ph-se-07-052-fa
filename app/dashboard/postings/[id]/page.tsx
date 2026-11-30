import type { Metadata } from "next"
import { Suspense } from "react"

import { AdminOnly } from "@/components/shared/admin-only"
import { applicationStatusLabel } from "@/components/shared/application-status-badge"
import { Loader } from "@/components/shared/loader"
import { StatusFilterSkeleton } from "@/components/shared/status-filter"
import { parseStatus } from "@/lib/dashboard"
import { parsePage } from "@/lib/pagination"
import { REVIEWABLE_STATUSES } from "@/lib/types"

import {
  ApplicationStatusFilter,
  PostingApplications,
  PostingSummary,
} from "../_components/posting-applications"

export const metadata: Metadata = {
  title: "Applications",
}

// Reads the URL, so it renders at request time
async function ApplicationsList({ params, searchParams }: PageProps<"/dashboard/postings/[id]">) {
  const [{ id }, query] = await Promise.all([params, searchParams])
  const page = parsePage(query.page)
  const status = parseStatus(REVIEWABLE_STATUSES, query.status)

  return (
    <div className="flex flex-col gap-6">
      {/* The loader at the summary's one-line height: a long title wraps, so no skeleton fits */}
      <Suspense fallback={<Loader className="min-h-13" />}>
        <PostingSummary postingId={id} />
      </Suspense>
      <ApplicationStatusFilter postingId={id} status={status} />
      {/* A page change jumps here, to the top of the table */}
      <div id="applications" className="jump-target-4">
        <Suspense fallback={<Loader />}>
          <PostingApplications postingId={id} page={page} status={status} />
        </Suspense>
      </div>
    </div>
  )
}

/*
A posting's paid applications, to shortlist, hire or reject; each change emails the applicant.
Admins only: the backend refuses anyone else, and the error shows in place
*/
export default function PostingApplicationsPage(props: PageProps<"/dashboard/postings/[id]">) {
  return (
    <section className="flex flex-col gap-6">
      <Suspense
        fallback={
          <div className="flex flex-col gap-6" aria-hidden="true">
            {/* The summary's place, at its one-line height; the loader below covers the wait */}
            <div className="min-h-13" />
            <StatusFilterSkeleton
              statuses={REVIEWABLE_STATUSES}
              statusLabel={applicationStatusLabel}
            />
            <Loader />
          </div>
        }
      >
        <AdminOnly>
          <ApplicationsList {...props} />
        </AdminOnly>
      </Suspense>
    </section>
  )
}

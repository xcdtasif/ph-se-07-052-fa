import type { Metadata } from "next"
import { Suspense } from "react"

import { AdminOnly } from "@/components/shared/admin-only"
import { parseStatus } from "@/lib/dashboard"
import { parsePage } from "@/lib/pagination"
import { REVIEWABLE_STATUSES } from "@/lib/types"

import {
  ApplicationStatusFilter,
  PostingApplications,
  PostingApplicationsSkeleton,
  PostingSummary,
  PostingSummarySkeleton,
} from "../../_components/posting-applications"
import Loading from "./loading"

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
      <Suspense fallback={<PostingSummarySkeleton />}>
        <PostingSummary postingId={id} />
      </Suspense>
      <ApplicationStatusFilter postingId={id} status={status} />
      {/* A page change jumps here, to the top of the table */}
      <div id="applications" className="jump-target-4">
        <Suspense fallback={<PostingApplicationsSkeleton />}>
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
      <Suspense fallback={<Loading />}>
        <AdminOnly>
          <ApplicationsList {...props} />
        </AdminOnly>
      </Suspense>
    </section>
  )
}

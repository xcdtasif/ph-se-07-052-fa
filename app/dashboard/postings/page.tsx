import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

import { AdminOnly } from "@/components/shared/admin-only"
import { jobStatusLabel } from "@/components/shared/job-status-badge"
import { Loader } from "@/components/shared/loader"
import { StatusFilterSkeleton } from "@/components/shared/status-filter"
import { buttonVariants } from "@/components/ui/button"
import { parseStatus } from "@/lib/dashboard"
import { parsePage } from "@/lib/pagination"
import { JOB_POSTING_STATUSES } from "@/lib/types"

import { AdminPostings, PostingStatusFilter } from "./_components/admin-postings"

export const metadata: Metadata = {
  title: "Job postings",
}

/*
Reads the URL, so it renders at request time. A new status or page keeps the current rows, faded,
until the next ones swap in
*/
async function PostingsList({
  searchParams,
}: Pick<PageProps<"/dashboard/postings">, "searchParams">) {
  const query = await searchParams
  const page = parsePage(query.page)
  const status = parseStatus(JOB_POSTING_STATUSES, query.status)

  return (
    <div className="flex flex-col gap-6">
      <PostingStatusFilter
        status={status}
        action={
          <Link href="/dashboard/postings/new" className={buttonVariants({ size: "sm" })}>
            Add job posting
          </Link>
        }
      />
      {/* A page change jumps here, to the top of the table */}
      <div id="postings" className="jump-target-4">
        <Suspense fallback={<Loader />}>
          <AdminPostings page={page} status={status} />
        </Suspense>
      </div>
    </div>
  )
}

function PostingsPageSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden="true">
      <StatusFilterSkeleton
        statuses={JOB_POSTING_STATUSES}
        statusLabel={jobStatusLabel}
        action="Add job posting"
      />
      <Loader />
    </div>
  )
}

/*
Every job posting, open or closed: post a new one, edit, close or reopen, delete one nobody has
applied to, and open one to review its applications. Admins only; the list is public, so
AdminOnly keeps it to them
*/
export default function PostingsPage({ searchParams }: PageProps<"/dashboard/postings">) {
  return (
    <section className="flex flex-col gap-6">
      <Suspense fallback={<PostingsPageSkeleton />}>
        <AdminOnly>
          <PostingsList searchParams={searchParams} />
        </AdminOnly>
      </Suspense>
    </section>
  )
}

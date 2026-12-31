import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

import { AdminOnly } from "@/components/shared/admin-only"
import { buttonVariants } from "@/components/ui/button"
import { parseStatus } from "@/lib/dashboard"
import { parsePage } from "@/lib/pagination"
import { JOB_POSTING_STATUSES } from "@/lib/types"

import {
  AdminPostings,
  PostingStatusFilter,
  AdminPostingsSkeleton,
} from "../_components/admin-postings"
import Loading from "./loading"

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
        <Suspense fallback={<AdminPostingsSkeleton />}>
          <AdminPostings page={page} status={status} />
        </Suspense>
      </div>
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
      <Suspense fallback={<Loading />}>
        <AdminOnly>
          <PostingsList searchParams={searchParams} />
        </AdminOnly>
      </Suspense>
    </section>
  )
}

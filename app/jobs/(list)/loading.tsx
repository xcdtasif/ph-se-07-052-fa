import { PageHeader } from "@/components/shared/page-header"

import { JobsViewSkeleton } from "../_components/jobs-skeleton"

// Shown on the way to the jobs list until its shell arrives; the same skeleton its page streams
export default function JobsLoading() {
  return (
    <section role="status" className="flex flex-col gap-6">
      <span className="sr-only">Loading</span>
      <PageHeader title="Jobs" />
      <JobsViewSkeleton />
    </section>
  )
}

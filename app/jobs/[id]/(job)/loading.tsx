import { PageHeader } from "@/components/shared/page-header"

import { JobSkeleton } from "../_components/job-skeleton"

/*
On the way to a job until its shell arrives: the back link, then the skeleton its page streams
*/
export default function JobLoading() {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6">
      <PageHeader back={{ href: "/jobs", label: "All jobs" }} />
      <JobSkeleton />
    </div>
  )
}

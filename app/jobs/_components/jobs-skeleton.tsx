import { JobGridSkeleton } from "@/components/shared/job-grid"
import { ListCountSkeleton } from "@/components/shared/list-count"
import { UrlFiltersSkeleton } from "@/components/shared/url-filters"

import { PAGE_SIZE } from "../_schemas/job-filters"

// The count and the cards, a whole page of them
export function JobResultsSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <ListCountSkeleton />
      <JobGridSkeleton count={PAGE_SIZE} />
    </div>
  )
}

// The filters and the results, for the first load
export function JobsViewSkeleton() {
  return (
    <>
      <UrlFiltersSkeleton selects={4} />
      <JobResultsSkeleton />
    </>
  )
}

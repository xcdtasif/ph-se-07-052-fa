import { Loader } from "@/components/shared/loader"

import { JobFiltersFormSkeleton } from "./job-filters-form"

// The filters and the results, for the first load
export function JobsViewSkeleton() {
  return (
    <>
      <JobFiltersFormSkeleton />
      <Loader />
    </>
  )
}

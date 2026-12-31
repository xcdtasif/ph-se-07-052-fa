import { Loader } from "@/components/shared/loader"
import { UrlFiltersSkeleton } from "@/components/shared/url-filters"

// The filters and the results, for the first load
export function JobsViewSkeleton() {
  return (
    <>
      <UrlFiltersSkeleton selects={4} />
      <Loader />
    </>
  )
}

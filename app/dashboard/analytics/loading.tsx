import { LoadingArea } from "@/components/shared/loading-area"
import { UrlFiltersSkeleton } from "@/components/shared/url-filters"

import { ByViewer } from "../_components/viewer"
import { OutageAnalyticsSkeleton } from "./_components/outage-analytics"

// The charts are in both shapes, so they don't show before the filters above them and then move
const shape = (filters: number, byZone: boolean) => (
  <>
    <UrlFiltersSkeleton selects={filters} search={false} />
    <OutageAnalyticsSkeleton byZone={byZone} />
  </>
)

// Two date boxes, and for an admin a zone picker before them and the zones' table at the end
export default function Loading() {
  return (
    <LoadingArea className="flex flex-col gap-6">
      <ByViewer admin={shape(3, true)} other={shape(2, false)} />
    </LoadingArea>
  )
}

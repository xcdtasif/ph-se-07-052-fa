import { LoadingArea } from "@/components/shared/loading-area"
import { UrlFiltersSkeleton } from "@/components/shared/url-filters"

import { AuditLogsSkeleton } from "./_components/audit-logs"

// The page's own skeleton, which it also shows while its data streams in: the filters too, so the
// table stays put when it arrives
export default function Loading() {
  return (
    <LoadingArea className="flex flex-col gap-6">
      <UrlFiltersSkeleton selects={4} search={false} />
      <AuditLogsSkeleton />
    </LoadingArea>
  )
}

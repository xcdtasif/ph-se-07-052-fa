import { LoadingArea } from "@/components/shared/loading-area"
import { reportStatusLabel } from "@/components/shared/report-status-badge"
import { StatusFilterSkeleton } from "@/components/shared/status-filter"
import { OUTAGE_REPORT_STATUSES } from "@/lib/types"

import { ZoneReportsSkeleton } from "./_components/zone-reports"

// The page's own skeleton, which it also shows while its data streams in: the filters too, so the
// table stays put when it arrives
export default function Loading() {
  return (
    <LoadingArea className="flex flex-col gap-6">
      <StatusFilterSkeleton statuses={OUTAGE_REPORT_STATUSES} statusLabel={reportStatusLabel} />
      <ZoneReportsSkeleton />
    </LoadingArea>
  )
}

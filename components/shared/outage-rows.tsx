import Link from "next/link"

import { ClippedWords } from "@/components/shared/clipped-words"
import { OutageStatusBadge } from "@/components/shared/outage-status-badge"
import { SkeletonText } from "@/components/shared/skeleton-text"
import { formatDateTime } from "@/lib/format"
import type { Outage } from "@/lib/types"
import { cn } from "@/lib/utils"

/*
Outages as stacked rows in one card, all left-aligned: the status badge, then the areas (the link
to the status page, cut after a whole word), then when it was confirmed, after the zone unless the
rows are already grouped by it. The cause is on the status page
*/
export function OutageRows({
  outages,
  showZone = true,
  className,
}: {
  outages: Outage[]
  showZone?: boolean
  className?: string
}) {
  return (
    <ul className={cn("bg-card divide-y overflow-hidden rounded-xl border", className)}>
      {outages.map((outage) => {
        const areaNames = outage.areas.map(({ name }) => name).join(", ")
        const confirmed = formatDateTime(outage.confirmedAt)
        const meta = showZone ? `${outage.zone.name} · ${confirmed}` : confirmed

        return (
          <li key={outage.id} className="flex flex-col gap-1.5 px-4 py-3">
            <OutageStatusBadge status={outage.status} forPublic />
            <Link
              href={`/outages/${outage.id}`}
              title={areaNames}
              className="group truncate text-sm font-medium"
            >
              <ClippedWords text={areaNames} underline />
            </Link>
            <p className="text-muted-foreground truncate text-sm tabular-nums" title={meta}>
              <ClippedWords text={meta} />
            </p>
          </li>
        )
      })}
    </ul>
  )
}

// The rows while they load
export function OutageRowsSkeleton({ count, className }: { count: number; className?: string }) {
  return (
    <div className={cn("bg-card divide-y overflow-hidden rounded-xl border", className)}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex flex-col gap-1.5 px-4 py-3">
          <span className="skeleton h-5 w-20 rounded-full" />
          <SkeletonText className="w-3/5 text-sm" />
          <SkeletonText className="w-2/5 text-sm" />
        </div>
      ))}
    </div>
  )
}

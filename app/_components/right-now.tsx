import { Zap } from "lucide-react"
import Link from "next/link"
import { Suspense } from "react"

import { ApiError } from "@/components/shared/api-error"
import { EmptyState } from "@/components/shared/empty-state"
import { LoadingArea } from "@/components/shared/loading-area"
import { OutageRows, OutageRowsSkeleton } from "@/components/shared/outage-rows"
import { SkeletonText } from "@/components/shared/skeleton-text"
import { buttonVariants } from "@/components/ui/button"
import { getActiveOutages } from "@/lib/outages"
import type { Outage } from "@/lib/types"

const smallOutlineButton = buttonVariants({ variant: "outline", size: "sm", className: "text-sm" })

// Zones in the order of their newest open outage, each with its outages newest first. The grid
// sets grid-cols-1 so a long list of areas truncates instead of widening the column
const byZone = (outages: Outage[]) => {
  const zones = new Map<string, { name: string; outages: Outage[] }>()

  for (const outage of outages) {
    const zone = zones.get(outage.zone.id) ?? { name: outage.zone.name, outages: [] }

    zone.outages.push(outage)
    zones.set(outage.zone.id, zone)
  }

  return [...zones.entries()]
}

const count = (n: number) => `${n} ${n === 1 ? "outage" : "outages"}`

async function ActiveOutages() {
  const result = await getActiveOutages()

  if (!result.success) {
    return <ApiError error={result} />
  }

  if (result.data.length === 0) {
    return <EmptyState icon={Zap} message="No outages right now." />
  }

  return (
    <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2 lg:grid-cols-3">
      {byZone(result.data).map(([id, zone]) => (
        <section key={id} aria-labelledby={`zone-${id}`} className="flex flex-col gap-3">
          <h3 id={`zone-${id}`} className="flex items-baseline justify-between gap-4">
            <span className="font-medium">{zone.name}</span>
            <span className="text-muted-foreground text-sm">{count(zone.outages.length)}</span>
          </h3>
          <OutageRows outages={zone.outages} showZone={false} />
        </section>
      ))}
    </div>
  )
}

// Three zones, a row across at lg, with an outage each
export function ActiveOutagesSkeleton() {
  return (
    <LoadingArea className="grid grid-cols-1 items-start gap-6 md:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2].map((zone) => (
        <div key={zone} className="flex flex-col gap-3">
          <div className="flex justify-between gap-4">
            <SkeletonText className="w-24" />
            <SkeletonText className="w-16 text-sm" />
          </div>
          <OutageRowsSkeleton count={1} />
        </div>
      ))}
    </LoadingArea>
  )
}

// Outages the power is still off for, by zone (three columns from lg), each opening its status page
export function RightNow() {
  return (
    <section aria-labelledby="right-now-heading" className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h2 id="right-now-heading" className="text-2xl font-semibold tracking-tight">
          Ongoing outages
        </h2>
        <Link href="/outages" className={smallOutlineButton}>
          All outages
        </Link>
      </div>
      <Suspense fallback={<ActiveOutagesSkeleton />}>
        <ActiveOutages />
      </Suspense>
    </section>
  )
}

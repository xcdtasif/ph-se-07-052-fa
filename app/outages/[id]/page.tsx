import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { ApiError } from "@/components/shared/api-error"
import { DetailList, DetailListSkeleton } from "@/components/shared/detail-list"
import { LoadingArea } from "@/components/shared/loading-area"
import { PageHeader } from "@/components/shared/page-header"
import { PILL_COLORS } from "@/components/shared/pill-colors"
import { SkeletonText } from "@/components/shared/skeleton-text"
import { TitleSkeleton } from "@/components/shared/title-skeleton"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { formatDateTime, formatShortDateTime } from "@/lib/format"
import { CAUSE_LABELS } from "@/lib/outage-causes"
import { getOutage } from "@/lib/outages"
import type { Outage, OutageStatus } from "@/lib/types"
import { cn } from "@/lib/utils"

const STATUSES: Record<OutageStatus, { label: string; className: string }> = {
  CONFIRMED: { label: "Confirmed", className: PILL_COLORS.red },
  ASSIGNED: { label: "Technician assigned", className: PILL_COLORS.amber },
  IN_PROGRESS: { label: "Repair in progress", className: PILL_COLORS.blue },
  RESTORED: { label: "Power restored", className: PILL_COLORS.emerald },
}

/*
The four steps every outage moves through, each with the time it was reached and its status's
solid colour. A temporary trip can be restored without work starting, so a step before a reached
one can be skipped
*/
const STEPS = [
  { label: "Confirmed", at: (outage: Outage) => outage.confirmedAt, color: "bg-red-600" },
  { label: "Assigned", at: (outage: Outage) => outage.assignedAt, color: "bg-amber-500" },
  { label: "In progress", at: (outage: Outage) => outage.startedAt, color: "bg-blue-600" },
  { label: "Restored", at: (outage: Outage) => outage.restoredAt, color: "bg-emerald-600" },
]

/*
A bar per step, coloured once reached, with its name and time centred under it, each on one line
at every width: text-xs on a phone, where a step is about 70px, and 11px with tighter letters on
a row under 17rem (a 320px phone). Steps not reached are greyed
*/
function Progress({ outage }: { outage: Outage }) {
  const reached = STEPS.map((step) => step.at(outage))
  const last = reached.findLastIndex((at) => at !== null)

  return (
    <ol className="@container grid grid-cols-4 gap-1 text-center whitespace-nowrap sm:gap-2">
      {STEPS.map(({ label, color }, index) => {
        const at = reached[index]

        return (
          <li key={label} className="flex flex-col gap-2">
            <span
              aria-hidden="true"
              className={cn("h-1.5 rounded-full", at ? color : "bg-muted")}
            />
            <span
              className={cn(
                "text-[11px] font-medium @[17rem]:text-xs sm:text-sm",
                !at && "text-muted-foreground",
              )}
              aria-current={index === last ? "step" : undefined}
            >
              {label}
            </span>
            {at ? (
              <time
                dateTime={at}
                title={formatDateTime(at)}
                className="text-muted-foreground text-[11px] tracking-tight tabular-nums @[17rem]:text-xs @[17rem]:tracking-normal"
              >
                {formatShortDateTime(at)}
              </time>
            ) : (
              <span className="text-muted-foreground text-[11px] @[17rem]:text-xs">
                {index < last ? "Skipped" : "Not yet"}
              </span>
            )}
          </li>
        )
      })}
    </ol>
  )
}

export async function generateMetadata({ params }: PageProps<"/outages/[id]">): Promise<Metadata> {
  const result = await getOutage((await params).id)

  if (!result.success) {
    return { title: "Outage" }
  }

  const zone = result.data.zone.name

  return {
    title: `Outage in ${zone}`,
    description: `Status, affected areas and progress of the outage in ${zone}.`,
  }
}

/*
One column on every screen, like the profile page: the title, the details card, the affected
areas, then the progress row
*/
const COLUMN_CLASS = "flex flex-col gap-6"

// A missing or malformed id is a 404 page; other failures show in place
async function OutageDetails({ params }: Pick<PageProps<"/outages/[id]">, "params">) {
  const result = await getOutage((await params).id)

  if (!result.success) {
    if (result.statusCode === 404 || result.statusCode === 400) {
      notFound()
    }

    return <ApiError error={result} />
  }

  const outage = result.data
  const status = STATUSES[outage.status]
  const details = [
    // Restoring needs the cause, so it's only ever missing on an open outage
    { label: "Cause", value: outage.cause ? CAUSE_LABELS[outage.cause] : "Not known yet" },
    ...(outage.reportCount > 0 ? [{ label: "Reports", value: String(outage.reportCount) }] : []),
    { label: "Areas", value: String(outage.areas.length) },
    { label: "Last update", value: formatDateTime(outage.updatedAt) },
  ]

  return (
    <div className={COLUMN_CLASS}>
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
            Outage
          </p>
          <Badge className={status.className}>{status.label}</Badge>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">Outage in {outage.zone.name}</h1>
        {outage.note && <p className="text-muted-foreground">{outage.note}</p>}
      </div>

      <aside>
        <DetailList rows={details} />
      </aside>

      <div className="flex flex-col gap-8">
        <section aria-labelledby="areas-heading" className="flex flex-col gap-4">
          <h2 id="areas-heading" className="text-lg font-semibold">
            Affected areas
          </h2>
          <Card className="py-0">
            <ul className="divide-y">
              {outage.areas.map((area) => (
                <li key={area.id} className="flex justify-between gap-4 px-4 py-3 text-sm">
                  <span>{area.name}</span>
                  <span className="text-muted-foreground text-right">
                    {area.feeder.name} ({area.feeder.code})
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </section>

        <section aria-labelledby="progress-heading" className="flex flex-col gap-4">
          <h2 id="progress-heading" className="text-lg font-semibold">
            Progress
          </h2>
          <Card>
            <CardContent>
              <Progress outage={outage} />
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  )
}

function OutageSkeleton() {
  return (
    <LoadingArea className={COLUMN_CLASS}>
      <TitleSkeleton />
      <DetailListSkeleton count={4} />
      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-4">
          <SkeletonText className="w-32 text-lg" />
          <Card className="gap-0 divide-y py-0">
            {[0, 1].map((row) => (
              <div key={row} className="flex justify-between gap-4 px-4 py-3 text-sm">
                <SkeletonText className="w-36" />
                <SkeletonText className="w-32" />
              </div>
            ))}
          </Card>
        </div>
        <div className="flex flex-col gap-4">
          <SkeletonText className="w-20 text-lg" />
          <Card>
            <CardContent className="grid grid-cols-4 gap-1 sm:gap-2">
              {STEPS.map(({ label }) => (
                <div key={label} className="flex flex-col items-center gap-2">
                  <span className="skeleton h-1.5 w-full rounded-full" />
                  <SkeletonText className="w-4/5 text-sm" />
                  <SkeletonText className="w-3/5 text-xs" />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </LoadingArea>
  )
}

export default function OutagePage({ params }: PageProps<"/outages/[id]">) {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6">
      <PageHeader back={{ href: "/outages", label: "All outages" }} />
      <Suspense fallback={<OutageSkeleton />}>
        <OutageDetails params={params} />
      </Suspense>
    </div>
  )
}

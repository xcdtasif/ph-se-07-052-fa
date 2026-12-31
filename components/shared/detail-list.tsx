import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

import { SkeletonText } from "./skeleton-text"

type Detail = { label: string; value: ReactNode }

/*
On the page it's a box of its own, with a line between rows. Inside a card it has no box and no
lines, just closer rows with the label and value at the card's own edges. What follows it in a card
goes under a dashed line, the card's only one
*/
const FRAME =
  "bg-card grid grid-cols-[auto_minmax(0,1fr)] divide-y overflow-hidden rounded-xl border text-sm in-data-[slot=card]:divide-y-0 in-data-[slot=card]:rounded-none in-data-[slot=card]:border-0 in-data-[slot=card]:bg-transparent"
const ROW = "col-span-2 grid min-h-11 grid-cols-subgrid in-data-[slot=card]:min-h-0"
const LABEL =
  "text-muted-foreground flex items-center px-4 py-2.5 in-data-[slot=card]:py-1.5 in-data-[slot=card]:pl-0"
const VALUE =
  "flex min-w-0 items-center justify-end px-4 py-2.5 text-right text-pretty break-words in-data-[slot=card]:py-1.5 in-data-[slot=card]:pr-0"

/*
Facts as a two-column table: a row per fact, the label on the left, the value
on the right. A long value wraps onto more lines, right-aligned, rather than being cut: a value cut
by whole words leaves a gap where the hidden word was, and an overflowing line can't be
right-aligned. Free text, like a request's reason, goes under the table instead
*/
export function DetailList({ rows, className }: { rows: Detail[]; className?: string }) {
  return (
    <dl className={cn(FRAME, className)}>
      {rows.map(({ label, value }) => (
        <div key={label} className={ROW}>
          <dt className={LABEL}>{label}</dt>
          <dd className={VALUE}>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

// The table while it loads, `count` rows tall
export function DetailListSkeleton({ count, className }: { count: number; className?: string }) {
  return (
    <div className={cn(FRAME, className)} aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className={ROW}>
          <div className={LABEL}>
            <SkeletonText className="w-20" />
          </div>
          <div className={VALUE}>
            <SkeletonText className="w-32" />
          </div>
        </div>
      ))}
    </div>
  )
}

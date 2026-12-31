import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"

import { FadeWhileLinkPending } from "./scroll-link"
import { SkeletonText } from "./skeleton-text"

/*
"Showing 1–10 of 42 users" above a filtered list, with Clear filters at the row's end only while a
filter is set (`clearHref`). The filter form resets its fields to the new URL; the scroll position
stays. The row is as tall as the button, so the list stays put when it comes and goes
*/
export function ListCount({
  page,
  pageSize,
  shown,
  total,
  noun,
  clearHref,
  listId,
}: {
  page: number
  pageSize: number
  // How many are on this page
  shown: number
  total: number
  // What the list holds, for one and for more
  noun: [one: string, many: string]
  clearHref?: string | false
  // The id of the list, faded while the unfiltered one loads
  listId: string
}) {
  const first = (page - 1) * pageSize + 1

  return (
    <div className="flex h-7 items-center justify-between gap-4">
      <p role="status" className="text-muted-foreground text-sm">
        Showing {first}–{first + shown - 1} of {total} {total === 1 ? noun[0] : noun[1]}
      </p>
      {clearHref && (
        <Link
          href={clearHref}
          scroll={false}
          className={buttonVariants({ variant: "outline", size: "sm", className: "text-sm" })}
        >
          Clear filters
          <FadeWhileLinkPending id={listId} />
        </Link>
      )}
    </div>
  )
}

// The row while the count loads
export function ListCountSkeleton() {
  return (
    <div className="flex h-7 items-center">
      <SkeletonText className="w-44 text-sm" />
    </div>
  )
}

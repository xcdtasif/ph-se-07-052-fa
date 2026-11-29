import Link from "next/link"
import type { ReactNode } from "react"

import { SkeletonButton } from "@/components/shared/skeleton-button"
import { ScrollFade } from "@/components/ui/scroll-fade"
import { cn } from "@/lib/utils"

import { ActiveDot } from "./active-dot"
import { FadeWhileLinkPending } from "./scroll-link"

type StatusFilterProps<Status extends string> = {
  // The nav's accessible name, e.g. "Filter requests by status"
  label: string
  statuses: readonly Status[]
  // The selected status, undefined for all
  status?: Status
  // The URL that shows `status` (undefined for all), from the first page
  href: (status?: Status) => string
  statusLabel: (status: Status) => string
  // The status badge's colours
  statusColors: (status: Status) => string
  // Off where a status is always selected
  showAll?: boolean
  // The id of the list the strip filters, faded while a status loads
  listId: string
  // A button at the row's end, e.g. Report outage; it stays put while the pills scroll
  action?: ReactNode
}

/*
One line of status pills in the badges' colours ("All", if shown, white with a thin ring), the
selected one with the dot under it. On a phone it scrolls sideways within the content width instead
of wrapping (ScrollFade). Picking a status keeps the scroll position, and the list's current
cards stay, faded, until that status's cards replace them. An action sits at the row's end.
*/
export function StatusFilter<Status extends string>({
  label,
  statuses,
  status,
  href,
  statusLabel,
  statusColors,
  showAll = true,
  listId,
  action,
}: StatusFilterProps<Status>) {
  const options = showAll ? [undefined, ...statuses] : statuses

  const nav = (
    <nav aria-label={label}>
      <ScrollFade>
        <ul className="flex w-max gap-2">
          {options.map((option) => {
            const selected = option === status

            return (
              // Room under the pill for the dot
              <li key={option ?? "ALL"} className="relative pb-2">
                <Link
                  href={href(option)}
                  scroll={false}
                  aria-current={selected ? "page" : undefined}
                  className={cn(
                    // The focus ring sits inside the pill; the scrolling row clips anything outside
                    "focus-visible:ring-ring flex h-7 items-center rounded-full px-3 text-sm font-medium whitespace-nowrap outline-none hover:brightness-95 focus-visible:ring-2 dark:hover:brightness-125 focus-visible:ring-inset",
                    option
                      ? statusColors(option)
                      : "bg-card text-foreground ring-foreground/15 ring-1 ring-inset",
                  )}
                >
                  {option ? statusLabel(option) : "All"}
                  <FadeWhileLinkPending id={listId} />
                </Link>
                {selected && <ActiveDot />}
              </li>
            )
          })}
        </ul>
      </ScrollFade>
    </nav>
  )

  return action ? (
    <div className="flex items-start gap-4">
      <div className="min-w-0 flex-1">{nav}</div>
      <div className="shrink-0">{action}</div>
    </div>
  ) : (
    nav
  )
}

/*
The pills' row while it loads: a pill per status, "All" first, each a skeleton sized by its real
label (drawn in transparent text, with the pill's own padding and type), with the room under it
for the current dot; and the row's button the same way when it has one, so nothing moves when
the row arrives
*/
export function StatusFilterSkeleton<Status extends string>({
  statuses,
  statusLabel,
  action,
}: {
  statuses: readonly Status[]
  statusLabel: (status: Status) => string
  // The row's button's text, e.g. "Add job posting"
  action?: string
}) {
  const pills = (
    <ul className="flex gap-2 overflow-hidden" aria-hidden="true">
      {["All", ...statuses.map(statusLabel)].map((label) => (
        <li key={label} className="shrink-0 pb-2">
          <span className="skeleton flex h-7 items-center rounded-full px-3 text-sm font-medium whitespace-nowrap text-transparent">
            {label}
          </span>
        </li>
      ))}
    </ul>
  )

  return action ? (
    <div className="flex items-start gap-4" aria-hidden="true">
      <div className="min-w-0 flex-1">{pills}</div>
      <SkeletonButton label={action} size="sm" />
    </div>
  ) : (
    pills
  )
}

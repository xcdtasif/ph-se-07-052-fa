import { Fragment, type CSSProperties, type ReactNode } from "react"

import { SkeletonText } from "@/components/shared/skeleton-text"
import { dhakaDayOf, dhakaEndTimeOf, dhakaInstant, dhakaTimeOf, shiftDay } from "@/lib/dhaka"
import type { Schedule, SlotStatus } from "@/lib/types"
import { cn } from "@/lib/utils"

export type TimelineSlot = Schedule["slots"][number]

// One track: a day's 24 hours on one feeder, under a label (the feeder, or the day)
type TimelineRow = { key: string; label: ReactNode; day: string; slots: TimelineSlot[] }

// What a block needs to draw itself, so a page can wrap it in a button of its own
export type TimelineBlock = {
  slot: TimelineSlot
  // The slot's times, feeder and status, for screen readers
  label: string
  // The times inside the block: both when it's wide enough, else just the start
  text: ReactNode
  className: string
  style: CSSProperties
}

const DAY_MINUTES = 24 * 60
const HOUR_MARKS = [0, 3, 6, 9, 12, 15, 18, 21, 24]

// A day's track: a faint bar with a line every 3 hours
export const TRACK =
  "bg-muted/50 relative h-9 rounded-md bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px)] bg-size-[12.5%_100%]"

const STATUS_LABELS: Record<SlotStatus, string> = {
  TENTATIVE: "Tentative",
  CONFIRMED: "Confirmed",
  CANCELLED: "Cancelled",
}

/*
One colour per status, as on the badges (U3): a forecast is outlined and hatched amber, a
confirmed cut solid blue, a cancelled one grey, faded and struck through
*/
const BLOCK_STATUS: Record<SlotStatus, string> = {
  TENTATIVE:
    "border border-amber-500 text-amber-900 bg-[repeating-linear-gradient(135deg,var(--color-amber-100)_0_6px,var(--color-amber-200)_6px_12px)] dark:text-amber-200 dark:bg-[repeating-linear-gradient(135deg,color-mix(in_oklch,var(--color-amber-400)_15%,transparent)_0_6px,color-mix(in_oklch,var(--color-amber-400)_30%,transparent)_6px_12px)]",
  CONFIRMED: "bg-blue-600 text-white dark:bg-blue-500",
  CANCELLED:
    "border border-gray-300 bg-gray-100 text-gray-500 line-through opacity-70 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-400",
}

// Minutes from the day's Dhaka midnight to an instant; below 0 or past a day for other days
const minutesInto = (day: string, instant: string) =>
  (new Date(instant).getTime() - dhakaInstant(day, "00:00").getTime()) / 60000

// "08:00 to 10:00" ("to 24:00" at midnight), with "+1 day" for an older slot ending after midnight
export const slotTimes = (slot: TimelineSlot) => {
  const end = dhakaEndTimeOf(slot.startsAt, slot.endsAt)
  const nextDay = end !== "24:00" && dhakaDayOf(slot.endsAt) !== dhakaDayOf(slot.startsAt)

  return `${dhakaTimeOf(slot.startsAt)} to ${end}${nextDay ? " (+1 day)" : ""}`
}

const slotLabel = (slot: TimelineSlot) =>
  `${slotTimes(slot)}, ${slot.feeder.name} (${slot.feeder.code}), ${STATUS_LABELS[slot.status]}`

/*
The slots on a day's track, each cut to the day: an overnight slot shows up to midnight on its
first day and from midnight on the next. Cancelled ones first, so a slot that took a cancelled
one's place draws over it
*/
export const blocksOn = (day: string, slots: TimelineSlot[]): TimelineBlock[] =>
  slots
    .map((slot) => ({
      slot,
      start: Math.max(0, minutesInto(day, slot.startsAt)),
      end: Math.min(DAY_MINUTES, minutesInto(day, slot.endsAt)),
    }))
    .filter(({ start, end }) => end > start)
    .toSorted(
      (a, b) => Number(b.slot.status === "CANCELLED") - Number(a.slot.status === "CANCELLED"),
    )
    .map(({ slot, start, end }) => {
      const fromYesterday = dhakaDayOf(slot.startsAt) !== day

      return {
        slot,
        label: `${slotLabel(slot)}${fromYesterday ? ", continued from the day before" : ""}`,
        text: (
          <>
            <span className="@[4.125rem]:hidden">{dhakaTimeOf(slot.startsAt)}</span>
            <span className="hidden @[4.125rem]:inline">
              {dhakaTimeOf(slot.startsAt)}–{dhakaEndTimeOf(slot.startsAt, slot.endsAt)}
            </span>
          </>
        ),
        className: cn(
          "focus-visible:ring-ring @container absolute inset-y-1 flex min-w-1 items-center overflow-hidden rounded-md px-1 text-[11px] font-medium whitespace-nowrap tabular-nums outline-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-offset-1",
          BLOCK_STATUS[slot.status],
        ),
        style: {
          left: `${(start / DAY_MINUTES) * 100}%`,
          width: `${((end - start) / DAY_MINUTES) * 100}%`,
        },
      }
    })

// A block that only shows the slot: focusable, so a keyboard user can read each one; a tooltip on hover
function ReadOnlyBlock({ block }: { block: TimelineBlock }) {
  return (
    <span
      title={block.label}
      role="img"
      tabIndex={0}
      aria-label={block.label}
      className={block.className}
      style={block.style}
    >
      <span aria-hidden="true" className="truncate">
        {block.text}
      </span>
    </span>
  )
}

// The hour labels for the tracks, every 3 hours (6 on a phone), the first and last kept inside the row
export function HourAxis() {
  return (
    <div aria-hidden="true" className="text-muted-foreground relative h-4 text-xs tabular-nums">
      {HOUR_MARKS.map((hour) => (
        <span
          key={hour}
          className={cn(
            "absolute",
            hour % 6 !== 0 && "max-sm:hidden",
            hour === 0 ? "left-0" : hour === 24 ? "right-0" : "-translate-x-1/2",
          )}
          style={hour > 0 && hour < 24 ? { left: `${(hour / 24) * 100}%` } : undefined}
        >
          {String(hour).padStart(2, "0")}:00
        </span>
      ))}
    </div>
  )
}

// What each look means: under a timeline, or once for a page of them
export function SlotLegend({
  statuses = ["TENTATIVE", "CONFIRMED", "CANCELLED"],
}: {
  statuses?: SlotStatus[]
}) {
  return (
    <ul className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs">
      {statuses.map((status) => (
        <li key={status} className="flex items-center gap-1.5">
          <span aria-hidden="true" className={cn("h-3 w-5 rounded-sm", BLOCK_STATUS[status])} />
          {STATUS_LABELS[status]}
        </li>
      ))}
    </ul>
  )
}

/*
Load shedding as 24-hour tracks, one per row (a feeder on one day, or one day of an area), with
each slot a block placed by its Dhaka start and end; lines every 3 hours. `renderBlock` lets a
page draw a block as a button of its own (the Zone Manager's Edit and Cancel); without it, or when
it returns nothing, blocks are read-only. For md and up: pages keep their per-day list on a phone
*/
export function SlotTimeline({
  rows,
  renderBlock,
  legend = true,
  className,
}: {
  rows: TimelineRow[]
  renderBlock?: (block: TimelineBlock) => ReactNode
  // Off where the page shows one legend for several timelines
  legend?: boolean
  className?: string
}) {
  return (
    <div className={cn("bg-card flex flex-col gap-2 rounded-xl border p-4", className)}>
      <div className="grid grid-cols-[10rem_1fr] gap-x-4">
        <span />
        <HourAxis />
      </div>
      <ul className="flex flex-col gap-1">
        {rows.map(({ key, label, day, slots }) => {
          const blocks = blocksOn(day, slots)

          return (
            <li key={key} className="grid grid-cols-[10rem_1fr] items-center gap-x-4">
              <span className="truncate text-sm">{label}</span>
              <div
                className={TRACK}
                // A track with nothing on it says so, rather than reading as nothing at all
                role={blocks.length === 0 ? "img" : undefined}
                aria-label={blocks.length === 0 ? "No load shedding" : undefined}
              >
                {blocks.map((block) => (
                  <Fragment key={block.slot.id}>
                    {renderBlock?.(block) ?? <ReadOnlyBlock block={block} />}
                  </Fragment>
                ))}
              </div>
            </li>
          )
        })}
      </ul>
      {legend && <SlotLegend />}
    </div>
  )
}

/*
The tracks while their slots load: the real hour axis and lines, empty, with `labels` where the
rows are already known, else `count` bars. Hidden on a phone, like the timeline
*/
export function SlotTimelineSkeleton({
  count = 0,
  labels,
  legend = true,
}: {
  count?: number
  labels?: { key: string; label: ReactNode }[]
  legend?: boolean
}) {
  const rows =
    labels ??
    Array.from({ length: count }, (_, index) => ({
      key: String(index),
      label: <SkeletonText className="w-28" />,
    }))

  return (
    <SlotTimeline
      className="hidden animate-pulse md:flex"
      legend={legend}
      // No slots, so the day is never read
      rows={rows.map((row) => ({ ...row, day: "", slots: [] }))}
    />
  )
}

// A day's slots on a phone while they load
export function SlotListSkeleton() {
  return (
    <div className="bg-card flex h-12 items-center justify-between gap-4 rounded-xl border px-4 text-sm md:hidden">
      <SkeletonText className="w-32" />
      <span className="skeleton h-5 w-20 rounded-full" />
    </div>
  )
}

// The slots that touch a day: those starting on it and overnight ones from the day before
export const slotsTouching = (day: string, slots: TimelineSlot[]) =>
  slots.filter(
    (slot) => dhakaDayOf(slot.startsAt) === day || dhakaDayOf(slot.startsAt) === shiftDay(day, -1),
  )

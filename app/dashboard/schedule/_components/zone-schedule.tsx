import Link from "next/link"
import type { ReactNode } from "react"

import { ApiError } from "@/components/shared/api-error"
import { LoadingArea } from "@/components/shared/loading-area"
import { RowActions } from "@/components/shared/row-actions"
import { SkeletonButton } from "@/components/shared/skeleton-button"
import { SkeletonRows } from "@/components/shared/skeleton-rows"
import { SkeletonText } from "@/components/shared/skeleton-text"
import { SlotStatusBadge } from "@/components/shared/slot-status-badge"
import {
  SlotLegend,
  SlotTimeline,
  SlotTimelineSkeleton,
  slotsTouching,
  slotTimes,
  type TimelineBlock,
} from "@/components/shared/slot-timeline"
import { TableFrame } from "@/components/shared/table-frame"
import { buttonVariants } from "@/components/ui/button"
import { ScrollFade } from "@/components/ui/scroll-fade"
import { TableCell, TableRow } from "@/components/ui/table"
import { apiFetch } from "@/lib/api"
import { authFetch, getCurrentUser } from "@/lib/auth-fetch"
import { zoneScheduleHref } from "@/lib/dashboard"
import { dhakaDayOf, dhakaEndTimeOf, dhakaTimeOf, formatDay, shiftDay } from "@/lib/dhaka"
import type { Feeder, Schedule } from "@/lib/types"

import { SlotClashProvider, ZoneSlotBlock } from "./slot-blocks"
import { CancelSlotDialog, ConfirmDayDialog, SlotDialog } from "./slot-dialogs"

const WEEK_DAYS = 7

// Fixed widths for the time ("22:00 to 02:00"), status and the Edit and Cancel slot icons
const COLUMNS = [
  { label: "Time", width: "w-44" },
  { label: "Feeder", width: undefined },
  { label: "Status", width: "w-32" },
  { label: "Actions", width: "w-24" },
]

function SlotsFrame({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <TableFrame columns={COLUMNS} className={className} tableClassName="min-w-160">
      {children}
    </TableFrame>
  )
}

// The focus ring sits inside: the scrolling row clips anything outside it
const weekButton = buttonVariants({
  variant: "outline",
  size: "sm",
  className: "text-sm focus-visible:ring-inset",
})

// A day's heading row: the day, and its Confirm button on the right
function DayHeading({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex h-7 items-center justify-between gap-4">
      <h2 className="font-medium">{children}</h2>
      {action}
    </div>
  )
}

// Two feeders with two slots each, on every day
export function ZoneScheduleSkeleton() {
  return (
    <LoadingArea className="flex flex-col gap-8">
      {/* The weeks' buttons, then the legend (from md) and Add slot at the row's end */}
      <div className="flex items-center gap-4">
        {/* Each sized by its real label, in transparent text, so the row doesn't shift */}
        <div className="flex min-w-0 flex-1 gap-3 overflow-hidden">
          {["Previous week", "This week", "Next week"].map((label) => (
            <SkeletonButton key={label} label={label} size="sm" className="text-sm" />
          ))}
        </div>
        <div className="flex shrink-0 items-center gap-6">
          <div className="hidden md:block">
            <SlotLegend />
          </div>
          <SkeletonButton label="Add slot" size="sm" />
        </div>
      </div>
      {Array.from({ length: WEEK_DAYS }, (_, day) => (
        <div key={day} className="flex flex-col gap-3">
          <DayHeading>
            <SkeletonText className="w-32" />
          </DayHeading>
          <SlotTimelineSkeleton count={2} legend={false} />
          <SlotsFrame className="md:hidden">
            <SkeletonRows columns={COLUMNS} count={4} />
          </SlotsFrame>
        </div>
      ))}
    </LoadingArea>
  )
}

/*
Per-user, uncached: reads cookies, so it sits inside <Suspense>. The Zone Manager's zone's slots
for the week from `from`, a day at a time, with the zone's feeders for a new slot. A slot that has
started can't change; a day's tentative slots can be confirmed from today on
*/
export async function ZoneSchedule({ from }: { from?: string }) {
  const me = await getCurrentUser()

  if (!me.success) {
    return <ApiError error={me} />
  }

  const zoneId = me.data.employee?.role === "ZONE_MANAGER" ? me.data.employee.zoneId : null

  if (!zoneId) {
    return (
      <ApiError
        error={{
          success: false,
          statusCode: 403,
          message: "You don't have permission to do this",
          errors: [],
        }}
      />
    )
  }

  const now = new Date()
  const today = dhakaDayOf(now)
  const start = from ?? today
  const end = shiftDay(start, WEEK_DAYS - 1)
  const [schedule, feeders] = await Promise.all([
    authFetch<Schedule>(`/schedules?zoneId=${zoneId}&from=${start}&to=${end}`),
    apiFetch<Feeder[]>(`/feeders?zoneId=${zoneId}`),
  ])

  if (!schedule.success) {
    return <ApiError error={schedule} />
  }

  if (!feeders.success) {
    return <ApiError error={feeders} />
  }

  const days = Array.from({ length: WEEK_DAYS }, (_, index) => shiftDay(start, index))
  const slotsOn = (day: string) =>
    schedule.data.slots.filter((slot) => dhakaDayOf(slot.startsAt) === day)

  // A slot that has started can't change; only a tentative one can move
  const actionsFor = (slot: Schedule["slots"][number]) => {
    const started = new Date(slot.startsAt) <= now

    return {
      canEdit: slot.status === "TENTATIVE" && !started,
      canCancel: slot.status !== "CANCELLED" && !started,
    }
  }

  // A block opens the slot's Edit and Cancel; one with neither is read-only
  const renderBlock = (block: TimelineBlock) => {
    const { slot } = block
    const { canEdit, canCancel } = actionsFor(slot)

    return (
      <ZoneSlotBlock
        block={block}
        title={slot.status === "TENTATIVE" ? "Tentative slot" : "Confirmed slot"}
        description={
          slot.status === "TENTATIVE" ? "It can still move." : "It can only be cancelled."
        }
        actions={
          canEdit || canCancel ? (
            <>
              {canCancel && <CancelSlotDialog slot={slot} />}
              {canEdit && <SlotDialog slot={slot} />}
            </>
          ) : undefined
        }
      />
    )
  }

  return (
    <SlotClashProvider>
      <div className="flex flex-col gap-8">
        {/*
          Like the status pills and their button: the weeks scroll sideways on a phone rather than
          wrapping, with Add slot kept at the row's end
        */}
        <div className="flex items-center gap-4">
          <nav aria-label="Weeks" className="min-w-0 flex-1">
            <ScrollFade>
              <div className="flex w-max gap-3">
                <Link href={zoneScheduleHref(shiftDay(start, -WEEK_DAYS))} className={weekButton}>
                  Previous week
                </Link>
                <Link href={zoneScheduleHref()} className={weekButton}>
                  This week
                </Link>
                <Link href={zoneScheduleHref(shiftDay(start, WEEK_DAYS))} className={weekButton}>
                  Next week
                </Link>
              </div>
            </ScrollFade>
          </nav>
          <div className="flex shrink-0 items-center gap-6">
            {/* One legend for the week's timelines, which show from md */}
            <div className="hidden md:block">
              <SlotLegend />
            </div>
            <SlotDialog feeders={feeders.data} defaultDate={start > today ? start : today} />
          </div>
        </div>

        {days.map((day) => {
          const slots = slotsOn(day)
          const tentative = slots.filter((slot) => slot.status === "TENTATIVE").length

          return (
            <section key={day} className="flex flex-col gap-3" aria-label={formatDay(day)}>
              <DayHeading
                action={tentative > 0 && day >= today ? <ConfirmDayDialog date={day} /> : undefined}
              >
                {formatDay(day)}
                {day === today && (
                  <span className="text-muted-foreground font-normal"> · Today</span>
                )}
              </DayHeading>
              {/* From md: a track per feeder; overnight slots from the day before show from midnight */}
              <SlotTimeline
                className="hidden md:flex"
                rows={feeders.data.map((feeder) => ({
                  key: feeder.id,
                  label: (
                    <>
                      {feeder.name} <span className="text-muted-foreground">({feeder.code})</span>
                    </>
                  ),
                  day,
                  slots: slotsTouching(day, schedule.data.slots).filter(
                    (slot) => slot.feederId === feeder.id,
                  ),
                }))}
                renderBlock={renderBlock}
                legend={false}
              />
              {/* On a phone: the day's slots as rows */}
              {slots.length === 0 ? (
                <p className="text-muted-foreground bg-card rounded-xl border px-4 py-3 text-sm md:hidden">
                  No load shedding planned.
                </p>
              ) : (
                <SlotsFrame className="md:hidden">
                  {slots.map((slot) => {
                    const { canEdit, canCancel } = actionsFor(slot)
                    const nextDay = dhakaDayOf(slot.endsAt) !== day

                    return (
                      <TableRow key={slot.id} className="h-12">
                        <TableCell className="tabular-nums">
                          {dhakaTimeOf(slot.startsAt)} to{" "}
                          {dhakaEndTimeOf(slot.startsAt, slot.endsAt)}
                          {nextDay && <span className="text-muted-foreground"> (+1 day)</span>}
                        </TableCell>
                        <TableCell>
                          {slot.feeder.name}{" "}
                          <span className="text-muted-foreground">({slot.feeder.code})</span>
                        </TableCell>
                        <TableCell>
                          <SlotStatusBadge status={slot.status} />
                        </TableCell>
                        {/* The buttons' focus rings need room past the cell */}
                        <TableCell className="overflow-visible!">
                          {(canEdit || canCancel) && (
                            <RowActions label={`${slotTimes(slot)}, ${slot.feeder.name}: actions`}>
                              {canEdit && <SlotDialog slot={slot} />}
                              {canCancel && <CancelSlotDialog slot={slot} />}
                            </RowActions>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </SlotsFrame>
              )}
            </section>
          )
        })}
      </div>
    </SlotClashProvider>
  )
}

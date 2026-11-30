import { z } from "zod"

import { dhakaInstant, isDate, shiftDay } from "@/lib/dhaka"
import { SLOT_HORIZON_DAYS, SLOT_MAX_HOURS, SLOT_MIN_MINUTES } from "@/lib/schedule"

export type SlotField = "feederId" | "date" | "start" | "end"

const MINUTE_MS = 60 * 1000
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/
// An end can also be 24:00, the midnight that ends the day
const END_TIME = /^(([01]\d|2[0-3]):[0-5]\d|24:00)$/

const windowFields = {
  date: z.string().refine(isDate, "Pick a day"),
  start: z.string().regex(TIME, "Pick a start time"),
  end: z.string().regex(END_TIME, "Pick an end time"),
}

type WindowValues = { date: string; start: string; end: string }

const toWindow = ({ date, start, end }: WindowValues) => ({
  startsAt: dhakaInstant(date, start),
  // 24:00 is the midnight starting the next day
  endsAt: end === "24:00" ? dhakaInstant(shiftDay(date, 1), "00:00") : dhakaInstant(date, end),
})

/*
The window from a Dhaka day and two clock times, checked against the backend's rules
(docs/api-docs/schedule.md#slot-times) once the day and both times are filled in. A slot ends by
midnight on its day, written 24:00 (00:00 is the start of the day, so it can't be an end)
*/
const checkWindow = (values: WindowValues, context: z.RefinementCtx) => {
  if (!isDate(values.date) || !TIME.test(values.start) || !END_TIME.test(values.end)) {
    return
  }

  const { startsAt, endsAt } = toWindow(values)
  const minutes = (endsAt.getTime() - startsAt.getTime()) / MINUTE_MS

  if (startsAt.getTime() <= Date.now()) {
    context.addIssue({
      code: "custom",
      path: ["start"],
      message: "That start time has already passed",
    })
  } else if (startsAt.getTime() > Date.now() + SLOT_HORIZON_DAYS * 24 * 60 * MINUTE_MS) {
    context.addIssue({
      code: "custom",
      path: ["date"],
      message: `Pick a day within the next ${SLOT_HORIZON_DAYS} days`,
    })
  }

  if (values.end === "00:00") {
    context.addIssue({ code: "custom", path: ["end"], message: "Use 24:00 for midnight" })
  } else if (values.end !== "24:00" && values.end <= values.start) {
    context.addIssue({
      code: "custom",
      path: ["end"],
      message: "End after the start, by 24:00",
    })
  } else if (minutes < SLOT_MIN_MINUTES || minutes > SLOT_MAX_HOURS * 60) {
    context.addIssue({
      code: "custom",
      path: ["end"],
      message: `A slot lasts ${SLOT_MIN_MINUTES} minutes to ${SLOT_MAX_HOURS} hours`,
    })
  }
}

// The window as the instants the backend takes
const withInstants = <Values extends WindowValues>(values: Values) => {
  const { startsAt, endsAt } = toWindow(values)

  return { ...values, startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString() }
}

export const createSlotSchema = z
  .object({ feederId: z.string().min(1, "Choose a feeder"), ...windowFields })
  .superRefine(checkWindow)
  .transform(withInstants)

// A slot keeps its feeder when it moves
export const updateSlotSchema = z
  .object(windowFields)
  .superRefine(checkWindow)
  .transform(withInstants)

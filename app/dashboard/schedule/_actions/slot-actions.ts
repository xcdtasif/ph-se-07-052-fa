"use server"

import { refresh } from "next/cache"
import { z } from "zod"

import type { ApiFailure } from "@/lib/api"
import { authFetch } from "@/lib/auth-fetch"
import { formText, type FormState } from "@/lib/form"
import type { Slot } from "@/lib/types"

import { createSlotSchema, updateSlotSchema, type SlotField } from "../_schemas/slot-schema"

type Values = Partial<Record<SlotField, string>>

const invalid = (fieldErrors: Partial<Record<SlotField, string[]>>, values: Values) => ({
  success: false,
  message: "Please fix the highlighted fields",
  fieldErrors,
  values,
})

/*
The backend's field errors under this form's fields. An overlap names the other slot in UTC, so
its own message ("overlaps another slot on the feeder") shows under the start instead
*/
const toSlotError = (failure: ApiFailure, values: Values): FormState<SlotField> => {
  if (failure.statusCode === 409) {
    return invalid({ start: [failure.message] }, values)
  }

  const fields: Record<string, SlotField> = {
    feederId: "feederId",
    startsAt: "start",
    endsAt: "end",
  }
  const fieldErrors: Partial<Record<SlotField, string[]>> = {}

  for (const { path, message } of failure.errors) {
    const field = fields[path]

    if (field) {
      fieldErrors[field] = [...(fieldErrors[field] ?? []), message]
    }
  }

  return Object.keys(fieldErrors).length > 0
    ? invalid(fieldErrors, values)
    : { success: false, message: failure.message, values }
}

const slotValues = (formData: FormData): Values => ({
  feederId: formText(formData, "feederId"),
  date: formText(formData, "date"),
  start: formText(formData, "start"),
  end: formText(formData, "end"),
})

export const createSlotAction = async (formData: FormData): Promise<FormState<SlotField>> => {
  const values = slotValues(formData)
  const parsed = createSlotSchema.safeParse(values)

  if (!parsed.success) {
    return invalid(z.flattenError(parsed.error).fieldErrors, values)
  }

  const { feederId, startsAt, endsAt } = parsed.data
  const result = await authFetch<Slot>("/schedules", {
    method: "POST",
    body: { feederId, startsAt, endsAt },
  })

  if (!result.success) {
    return toSlotError(result, values)
  }

  refresh()

  return { success: true, message: result.message }
}

// Moves a tentative slot; one confirmed, cancelled or started meanwhile refreshes to show it
export const updateSlotAction = async (
  id: string,
  formData: FormData,
): Promise<FormState<SlotField>> => {
  const { feederId: _, ...values } = slotValues(formData)
  const parsed = updateSlotSchema.safeParse(values)

  if (!parsed.success) {
    return invalid(z.flattenError(parsed.error).fieldErrors, values)
  }

  const { startsAt, endsAt } = parsed.data
  const result = await authFetch<Slot>(`/schedules/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: { startsAt, endsAt },
  })

  if (!result.success) {
    if (result.statusCode === 404 || (result.statusCode === 409 && result.errors.length === 0)) {
      refresh()

      return { success: false, message: result.message, values }
    }

    return toSlotError(result, values)
  }

  refresh()

  return { success: true, message: result.message }
}

// No fields: the outcome shows as a toast, and a slot that changed meanwhile refreshes
const settle = (result: Awaited<ReturnType<typeof authFetch>>): FormState<never> => {
  if (result.success || result.statusCode === 409 || result.statusCode === 404) {
    refresh()
  }

  return { success: result.success, message: result.message }
}

export const cancelSlotAction = async (id: string) =>
  settle(await authFetch<Slot>(`/schedules/${encodeURIComponent(id)}/cancel`, { method: "PATCH" }))

export const confirmDayAction = async (date: string) =>
  settle(await authFetch("/schedules/confirm", { method: "POST", body: { date } }))

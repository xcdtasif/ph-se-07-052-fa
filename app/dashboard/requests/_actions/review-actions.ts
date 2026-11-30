"use server"

import { refresh } from "next/cache"

import { authFetch } from "@/lib/auth-fetch"
import { formText, invalid, toFormError, type FormState } from "@/lib/form"
import type { ReviewServiceRequest } from "@/lib/types"

import { approveSchema, rejectSchema, type ReviewField } from "../_schemas/review-schema"

// Sends the review; a request reviewed or cancelled meanwhile refreshes, so its row shows where it stands
const review = async (
  id: string,
  verb: "approve" | "reject",
  body: object,
  values: FormState<ReviewField>["values"],
) => {
  const result = await authFetch<ReviewServiceRequest>(
    `/service-requests/${encodeURIComponent(id)}/${verb}`,
    { method: "PATCH", body },
  )

  if (!result.success) {
    if (result.statusCode === 409 || result.statusCode === 404) {
      refresh()
    }

    return toFormError<ReviewField>(result, values)
  }

  refresh()

  return { success: true, message: result.message }
}

// A disconnection takes no meter: approving it ends the connection at once
export const approveRequestAction = async (
  id: string,
  needsMeter: boolean,
  formData: FormData,
): Promise<FormState<ReviewField>> => {
  if (!needsMeter) {
    return review(id, "approve", {}, undefined)
  }

  const values = { meterNumber: formText(formData, "meterNumber") }
  const parsed = approveSchema.safeParse(values)

  if (!parsed.success) {
    return invalid(parsed.error, values)
  }

  return review(id, "approve", parsed.data, values)
}

export const rejectRequestAction = async (
  id: string,
  formData: FormData,
): Promise<FormState<ReviewField>> => {
  const values = { reason: formText(formData, "reason") }
  const parsed = rejectSchema.safeParse(values)

  if (!parsed.success) {
    return invalid(parsed.error, values)
  }

  return review(id, "reject", parsed.data, values)
}

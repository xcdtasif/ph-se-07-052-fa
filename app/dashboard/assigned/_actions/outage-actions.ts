"use server"

import { refresh } from "next/cache"
import { z } from "zod"

import { authFetch } from "@/lib/auth-fetch"
import { formText, toFormError, type FormState } from "@/lib/form"
import type { Outage } from "@/lib/types"

import {
  outageStatusSchema,
  type OutageStatusField,
  type OutageStep,
} from "../_schemas/outage-status-schema"

// Starts work on the technician's outage or restores its power
export const updateOutageStatusAction = async (
  outageId: string,
  status: OutageStep,
  causeRequired: boolean,
  formData: FormData,
): Promise<FormState<OutageStatusField>> => {
  const values = { cause: formText(formData, "cause") }
  const parsed = outageStatusSchema(causeRequired).safeParse(values)

  if (!parsed.success) {
    return {
      success: false,
      message: "Please fix the highlighted fields",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values,
    }
  }

  const result = await authFetch<Outage>(`/outages/${encodeURIComponent(outageId)}/status`, {
    method: "PATCH",
    body: { status, cause: parsed.data.cause },
  })

  if (!result.success) {
    // Reassigned, already moved on, or changed meanwhile: show where it stands now
    if (result.statusCode === 409 || result.statusCode === 403) {
      refresh()
    }

    return toFormError(result, values)
  }

  refresh()

  return { success: true, message: result.message }
}

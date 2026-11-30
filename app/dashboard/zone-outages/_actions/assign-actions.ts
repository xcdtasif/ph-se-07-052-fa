"use server"

import { refresh } from "next/cache"
import { z } from "zod"

import { authFetch } from "@/lib/auth-fetch"
import { formText, toFormError, type FormState } from "@/lib/form"
import type { Outage } from "@/lib/types"

import { assignSchema, type AssignField } from "../_schemas/outage-schemas"

// Gives the outage to a technician of the zone, or hands it to another before work starts
export const assignTechnicianAction = async (
  outageId: string,
  formData: FormData,
): Promise<FormState<AssignField>> => {
  const values = { technicianId: formText(formData, "technicianId") }
  const parsed = assignSchema.safeParse(values)

  if (!parsed.success) {
    return {
      success: false,
      message: "Please fix the highlighted fields",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values,
    }
  }

  const result = await authFetch<Outage>(`/outages/${encodeURIComponent(outageId)}/assign`, {
    method: "PATCH",
    body: parsed.data,
  })

  if (!result.success) {
    // Started, restored, or the technician took another job meanwhile: show where things stand
    if (result.statusCode === 409) {
      refresh()
    }

    return toFormError(result, values)
  }

  refresh()

  return { success: true, message: result.message }
}

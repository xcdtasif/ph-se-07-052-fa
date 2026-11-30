"use server"

import { refresh } from "next/cache"
import { z } from "zod"

import { authFetch } from "@/lib/auth-fetch"
import { formText, type FormState } from "@/lib/form"
import type { Outage } from "@/lib/types"

import { confirmOutageSchema, type ConfirmField } from "../_schemas/outage-schemas"

/*
Confirms an outage over areas picked by hand, for a fault no customer has reported yet; every
pending report in them is linked. An area taken by another outage meanwhile (409) refreshes, so
the picker greys it out
*/
export const confirmAreasOutageAction = async (
  formData: FormData,
): Promise<FormState<ConfirmField>> => {
  const values = { note: formText(formData, "note") }
  const parsed = confirmOutageSchema.safeParse({
    areaIds: formData.getAll("areaIds").filter((value) => typeof value === "string"),
    note: values.note,
  })

  if (!parsed.success) {
    return {
      success: false,
      message: "Please fix the highlighted fields",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values,
    }
  }

  const { areaIds, note } = parsed.data
  const result = await authFetch<Outage>("/outages", {
    method: "POST",
    body: { areaIds, ...(note && { note }) },
  })

  if (!result.success) {
    if (result.statusCode === 409 || result.statusCode === 404) {
      refresh()
    }

    return result.statusCode === 409 || result.statusCode === 404
      ? {
          success: false,
          message: result.message,
          fieldErrors: { areaIds: [result.message] },
          values,
        }
      : { success: false, message: result.message, values }
  }

  refresh()

  return { success: true, message: result.message }
}

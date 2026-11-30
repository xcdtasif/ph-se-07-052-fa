"use server"

import { refresh } from "next/cache"
import { z } from "zod"

import { authFetch } from "@/lib/auth-fetch"
import { formText, toFormError, type FormState } from "@/lib/form"
import type { OutageReport } from "@/lib/types"

import { reportSchema, type ReportField } from "../_schemas/report-schema"

/*
Reports an outage in the customer's area. The backend's message says whether it's waiting for
the Zone Manager or joined an outage already confirmed there
*/
export const reportOutageAction = async (formData: FormData): Promise<FormState<ReportField>> => {
  const values = { description: formText(formData, "description") }
  const parsed = reportSchema.safeParse(values)

  if (!parsed.success) {
    return {
      success: false,
      message: "Please fix the highlighted fields",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values,
    }
  }

  const result = await authFetch<OutageReport>("/outage-reports", {
    method: "POST",
    body: parsed.data,
  })

  if (!result.success) {
    return toFormError(result, values)
  }

  // The new report goes to the top of the list
  refresh()

  return { success: true, message: result.message }
}

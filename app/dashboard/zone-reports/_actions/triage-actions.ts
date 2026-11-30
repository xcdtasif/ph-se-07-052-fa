"use server"

import { refresh } from "next/cache"

import { authFetch } from "@/lib/auth-fetch"
import { formText, invalid, toFormError, type FormState } from "@/lib/form"

import { confirmSchema, dismissSchema, type TriageField } from "../_schemas/triage-schema"

// A report handled meanwhile refreshes, so its row shows where it stands
const send = async (
  path: string,
  method: "PATCH" | "POST",
  body: object,
  values: FormState<TriageField>["values"],
): Promise<FormState<TriageField>> => {
  const result = await authFetch(path, { method, body })

  if (!result.success) {
    if (result.statusCode === 409 || result.statusCode === 404) {
      refresh()
    }

    return toFormError<TriageField>(result, values)
  }

  refresh()

  return { success: true, message: result.message }
}

// Not an outage: the customer sees the reason
export const dismissReportAction = async (
  reportId: string,
  formData: FormData,
): Promise<FormState<TriageField>> => {
  const values = { reason: formText(formData, "reason") }
  const parsed = dismissSchema.safeParse(values)

  if (!parsed.success) {
    return invalid(parsed.error, values)
  }

  return send(
    `/outage-reports/${encodeURIComponent(reportId)}/dismiss`,
    "PATCH",
    parsed.data,
    values,
  )
}

/*
Confirms an outage in the report's area, which links every pending report there. The note is
optional and shown on the public status page
*/
export const confirmOutageAction = async (
  reportId: string,
  formData: FormData,
): Promise<FormState<TriageField>> => {
  const values = { note: formText(formData, "note") }
  const parsed = confirmSchema.safeParse(values)

  if (!parsed.success) {
    return invalid(parsed.error, values)
  }

  return send(
    "/outages",
    "POST",
    { reportIds: [reportId], ...(parsed.data.note && { note: parsed.data.note }) },
    values,
  )
}

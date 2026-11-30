"use server"

import { refresh } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { authFetch } from "@/lib/auth-fetch"
import { formText, toFormError, type FormState } from "@/lib/form"
import type { Checkout, ServiceRequest, ServiceRequestType } from "@/lib/types"

import { REQUEST_SCHEMAS, type RequestField } from "../_schemas/request-schema"

// Sends a request of `type` with that type's fields; the page then shows it as the open request
export const requestServiceAction = async (
  type: ServiceRequestType,
  formData: FormData,
): Promise<FormState<RequestField>> => {
  const schema = REQUEST_SCHEMAS[type]
  const values = Object.fromEntries(
    Object.keys(schema.shape).map((field) => [field, formText(formData, field)]),
  ) as Partial<Record<RequestField, string>>
  const parsed = schema.safeParse(values)

  if (!parsed.success) {
    return {
      success: false,
      message: "Please fix the highlighted fields",
      // Each type's schema has its own error type; the field names are all RequestFields
      fieldErrors: z.flattenError(parsed.error as z.ZodError<Partial<Record<RequestField, string>>>)
        .fieldErrors,
      values,
    }
  }

  const result = await authFetch<ServiceRequest>("/service-requests", {
    method: "POST",
    body: { type, ...parsed.data },
  })

  if (!result.success) {
    // Another request opened meanwhile, or the connection changed: show where things stand
    if (result.statusCode === 409) {
      refresh()
    }

    return toFormError(result, values)
  }

  refresh()

  return { success: true, message: result.message }
}

// Cancels the open request, which frees an approved meter
export const cancelRequestAction = async (requestId: string): Promise<FormState<never>> => {
  const result = await authFetch<ServiceRequest>(
    `/service-requests/${encodeURIComponent(requestId)}/cancel`,
    { method: "PATCH" },
  )

  refresh()

  return result.success ? { success: true, message: result.message } : toFormError(result)
}

/*
Opens a Stripe Checkout for an approved request's fee and sends the user there. While one is open
the backend returns the same URL, so a double click doesn't start a second checkout
*/
export const payRequestAction = async (requestId: string): Promise<FormState<never>> => {
  const result = await authFetch<Checkout>(
    `/service-requests/${encodeURIComponent(requestId)}/pay`,
    { method: "POST" },
  )

  if (!result.success) {
    if (result.statusCode === 409) {
      refresh()
    }

    return toFormError(result)
  }

  redirect(result.data.checkoutUrl)
}

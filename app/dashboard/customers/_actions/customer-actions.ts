"use server"

import { refresh } from "next/cache"
import { z } from "zod"

import { authFetch } from "@/lib/auth-fetch"
import { formText, toFormError, type FormState } from "@/lib/form"
import type { Customer } from "@/lib/types"

import { addressSchema, disconnectSchema, type CustomerField } from "../_schemas/customer-schema"

/*
Sends the change; a customer disconnected meanwhile (404) refreshes, so the row leaves the list.
The backend's field errors (the address already on record) show under the field
*/
const send = async (
  id: string,
  verb: "address" | "disconnect",
  field: CustomerField,
  schema: z.ZodType<Partial<Record<CustomerField, string>>>,
  formData: FormData,
): Promise<FormState<CustomerField>> => {
  const values = { [field]: formText(formData, field) }
  const parsed = schema.safeParse(values)

  if (!parsed.success) {
    return {
      success: false,
      message: "Please fix the highlighted fields",
      fieldErrors: z.flattenError(parsed.error)
        .fieldErrors as FormState<CustomerField>["fieldErrors"],
      values,
    }
  }

  const result = await authFetch<Customer>(`/customers/${encodeURIComponent(id)}/${verb}`, {
    method: "PATCH",
    body: parsed.data,
  })

  if (!result.success) {
    if (result.statusCode === 404) {
      refresh()
    }

    return toFormError<CustomerField>(result, values)
  }

  refresh()

  return { success: true, message: result.message }
}

export const correctAddressAction = async (id: string, formData: FormData) =>
  send(id, "address", "address", addressSchema, formData)

export const disconnectCustomerAction = async (id: string, formData: FormData) =>
  send(id, "disconnect", "reason", disconnectSchema, formData)

"use server"

import { refresh } from "next/cache"
import { z } from "zod"

import { authFetch } from "@/lib/auth-fetch"
import { formText, toFormError, type FormState } from "@/lib/form"
import type { User } from "@/lib/types"

import {
  connectionSchema,
  profileSchema,
  type ConnectionField,
  type ProfileField,
} from "../_schemas/profile-schema"

export const updateProfileAction = async (formData: FormData): Promise<FormState<ProfileField>> => {
  const values = { name: formText(formData, "name") }
  const parsed = profileSchema.safeParse(values)

  if (!parsed.success) {
    return {
      success: false,
      message: "Please fix the highlighted fields",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values,
    }
  }

  const result = await authFetch<User>("/users/me", { method: "PATCH", body: parsed.data })

  if (!result.success) {
    return toFormError(result, values)
  }

  // Re-render the page so the navbar and profile show the new name
  refresh()

  return { success: true, message: result.message, values: { name: result.data.name } }
}

/*
Creates the user's electricity connection (their customer profile), or changes its area or meter
number. An empty meter number is left out of a new one and clears an existing one
*/
export const saveConnectionAction = async (
  hasConnection: boolean,
  formData: FormData,
): Promise<FormState<ConnectionField>> => {
  const values = {
    areaId: formText(formData, "areaId"),
    meterNumber: formText(formData, "meterNumber"),
  }
  const parsed = connectionSchema.safeParse(values)

  if (!parsed.success) {
    return {
      success: false,
      message: "Please fix the highlighted fields",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values,
    }
  }

  const { areaId, meterNumber } = parsed.data
  const result = await authFetch("/customers/me", {
    method: hasConnection ? "PATCH" : "POST",
    body: hasConnection
      ? { areaId, meterNumber: meterNumber || null }
      : { areaId, meterNumber: meterNumber || undefined },
  })

  if (!result.success) {
    return toFormError(result, values)
  }

  // Re-render the page so the details, and the dashboard's customer pages, see the connection
  refresh()

  return { success: true, message: result.message, values: parsed.data }
}

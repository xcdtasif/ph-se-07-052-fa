"use server"

import { refresh } from "next/cache"
import { z } from "zod"

import { setAuthCookies } from "@/lib/auth-cookies"
import { authFetch } from "@/lib/auth-fetch"
import { formText, toFormError, type FormState } from "@/lib/form"
import type { AuthResponse, User } from "@/lib/types"

import {
  changePasswordSchema,
  detailsSchema,
  type ChangePasswordField,
  type DetailsField,
} from "../_schemas/account-schema"

// Saves the name and, when filled in, the phone
export const updateDetailsAction = async (formData: FormData): Promise<FormState<DetailsField>> => {
  const values = { name: formText(formData, "name"), phone: formText(formData, "phone") }
  const parsed = detailsSchema.safeParse(values)

  if (!parsed.success) {
    return {
      success: false,
      message: "Please fix the highlighted fields",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values,
    }
  }

  const { name, phone } = parsed.data
  const result = await authFetch<User>("/users/me", {
    method: "PATCH",
    body: { name, ...(phone && { phone }) },
  })

  if (!result.success) {
    return toFormError(result, values)
  }

  // Re-render the page so the details show the change
  refresh()

  return {
    success: true,
    message: result.message,
    values: { name: result.data.name, phone: result.data.phone ?? "" },
  }
}

/*
Changes the password. The backend ends every other session and returns a new one for this device,
which replaces the cookies so the user stays logged in here
*/
export const changePasswordAction = async (
  formData: FormData,
): Promise<FormState<ChangePasswordField>> => {
  const parsed = changePasswordSchema.safeParse({
    currentPassword: formText(formData, "currentPassword"),
    newPassword: formText(formData, "newPassword"),
  })

  if (!parsed.success) {
    return {
      success: false,
      message: "Please fix the highlighted fields",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    }
  }

  const result = await authFetch<AuthResponse>("/auth/change-password", {
    method: "PATCH",
    body: parsed.data,
  })

  if (!result.success) {
    return toFormError(result)
  }

  await setAuthCookies(result.data)

  return { success: true, message: result.message }
}

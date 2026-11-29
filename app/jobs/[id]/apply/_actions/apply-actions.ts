"use server"

import { apiFetch } from "@/lib/api"
import { applicationsPath } from "@/lib/applications"
import { getClientIp } from "@/lib/client-ip"
import { formText, invalid, toFormError, type FormState } from "@/lib/form"

import {
  applyCodeSchema,
  verifyApplyCodeSchema,
  type ApplyCodeField,
  type VerifyApplyCodeField,
} from "../_schemas/apply-schemas"

/*
Step 1 for a visitor: emails a code for this posting. An email that already applied gets its
status link emailed instead, which the backend answers with a 409 that the form shows
*/
export const sendApplyCodeAction = async (
  jobPostingId: string,
  formData: FormData,
): Promise<FormState<ApplyCodeField>> => {
  const values = { email: formText(formData, "email") }
  const parsed = applyCodeSchema.safeParse({
    ...values,
    turnstileToken: formText(formData, "turnstileToken"),
  })

  if (!parsed.success) {
    return invalid(parsed.error, values)
  }

  const result = await apiFetch<{ email: string }>(`${applicationsPath(jobPostingId)}/otp`, {
    method: "POST",
    body: parsed.data,
    clientIp: await getClientIp(),
  })

  if (!result.success) {
    return toFormError(result, values)
  }

  // The email as the backend stored it, for the next steps
  return { success: true, message: result.message, values: { email: result.data.email } }
}

// Step 2: the code proves the email; the token it returns carries that proof to the form
export const verifyApplyCodeAction = async (
  jobPostingId: string,
  formData: FormData,
): Promise<FormState<VerifyApplyCodeField>> => {
  const values = { email: formText(formData, "email"), otp: formText(formData, "otp") }
  const parsed = verifyApplyCodeSchema.safeParse(values)

  if (!parsed.success) {
    return invalid(parsed.error, values)
  }

  const result = await apiFetch<{ email: string; applicationToken: string }>(
    `${applicationsPath(jobPostingId)}/verify`,
    { method: "POST", body: parsed.data, clientIp: await getClientIp() },
  )

  if (!result.success) {
    return toFormError(result, values)
  }

  return {
    success: true,
    message: result.message,
    values: { email: result.data.email, applicationToken: result.data.applicationToken },
  }
}

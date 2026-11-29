import "server-only"
import { cookies } from "next/headers"

import { apiFetch } from "@/lib/api"
import { applicationStatusHref, applicationsPath } from "@/lib/applications"
import { getClientIp } from "@/lib/client-ip"
import { formText, invalid, toFormError, type FormState } from "@/lib/form"
import type { Application, Checkout } from "@/lib/types"

import { applySchema, type ApplyField } from "../_schemas/apply-schemas"

/*
Step 3: saves the application, then opens the checkout for its fee. A visitor sends the token
from step 2; a logged-in user sends their session instead, and the backend uses their account's
email. The form goes on to `redirectTo`: the checkout, or the status page with its Pay button if
the checkout couldn't open. Called by the submit route, which the form posts to so it can show
the CV's upload progress
*/
export const submitApplication = async (
  jobPostingId: string,
  formData: FormData,
): Promise<FormState<ApplyField>> => {
  const values = { name: formText(formData, "name"), phone: formText(formData, "phone") }
  const parsed = applySchema.safeParse({ ...values, cv: formData.get("cv") })

  if (!parsed.success) {
    return invalid(parsed.error, values)
  }

  const applicationToken = formText(formData, "applicationToken")
  const { name, phone, cv } = parsed.data
  const body = new FormData()
  body.set("name", name)
  body.set("phone", phone)
  body.set("cv", cv, cv.name)

  if (applicationToken) {
    body.set("applicationToken", applicationToken)
  }

  const clientIp = await getClientIp()
  // A visitor's token decides the email, so the session is only sent without one
  const accessToken = applicationToken ? undefined : (await cookies()).get("accessToken")?.value
  const result = await apiFetch<Application>(applicationsPath(jobPostingId), {
    method: "POST",
    body,
    clientIp,
    accessToken,
  })

  if (!result.success) {
    return toFormError(result, values)
  }

  const { statusToken } = result.data
  const checkout = await apiFetch<Checkout>(
    `/applications/status/${encodeURIComponent(statusToken)}/pay`,
    { method: "POST", clientIp },
  )

  return {
    success: true,
    message: "Application saved",
    redirectTo: checkout.success ? checkout.data.checkoutUrl : applicationStatusHref(statusToken),
  }
}

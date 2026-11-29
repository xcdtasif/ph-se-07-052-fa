"use server"

import { refresh } from "next/cache"
import { redirect } from "next/navigation"

import { apiFetch } from "@/lib/api"
import { getClientIp } from "@/lib/client-ip"
import { toFormError, type FormState } from "@/lib/form"
import type { Checkout } from "@/lib/types"

/*
Opens a Stripe Checkout for an application's fee and sends the payer there. The status link's
token is the only key, so it works logged in or not. While one is open the backend returns the
same URL, so a retry or a double click doesn't start a second checkout
*/
export const payApplicationAction = async (statusToken: string): Promise<FormState<never>> => {
  const result = await apiFetch<Checkout>(
    `/applications/status/${encodeURIComponent(statusToken)}/pay`,
    { method: "POST", clientIp: await getClientIp() },
  )

  if (!result.success) {
    // Already paid or the posting closed: show where things stand now
    if (result.statusCode === 409) {
      refresh()
    }

    return toFormError(result)
  }

  redirect(result.data.checkoutUrl)
}

"use server"

import { refresh, updateTag } from "next/cache"
import { z } from "zod"

import { authFetch } from "@/lib/auth-fetch"
import { formText, toFormError, type FormState } from "@/lib/form"
import { SERVICE_FEES_TAG } from "@/lib/service-fees"
import type { ServiceFee } from "@/lib/types"

import { feeSchema, type FeeField } from "../_schemas/fee-schema"

/*
Sets a type's fee. The public fee list is cached, so its tag is expired for customers' connection
pages; this page reads the fees uncached and just refreshes
*/
export const updateFeeAction = async (
  type: ServiceFee["type"],
  formData: FormData,
): Promise<FormState<FeeField>> => {
  const values = { amount: formText(formData, "amount") }
  const parsed = feeSchema.safeParse(values)

  if (!parsed.success) {
    return {
      success: false,
      message: "Please fix the highlighted fields",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values,
    }
  }

  const result = await authFetch<ServiceFee>(`/service-fees/${type}`, {
    method: "PATCH",
    body: parsed.data,
  })

  if (!result.success) {
    return toFormError<FeeField>(result, values)
  }

  updateTag(SERVICE_FEES_TAG)
  refresh()

  return { success: true, message: result.message }
}

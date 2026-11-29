"use client"

import { useState, useTransition } from "react"
import { toast } from "sonner"

import type { FormState } from "@/lib/form"

type FormValue = string | string[] | File | null | undefined

// The form's values as the FormData its server action reads; a missing value is left out
const toFormData = (values: Record<string, FormValue>) => {
  const formData = new FormData()

  for (const [name, value] of Object.entries(values)) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item !== null && item !== undefined) {
        formData.append(name, item)
      }
    }
  }

  return formData
}

/*
Sends a TanStack form's values to its server action, once the form's own Zod check has passed.
The action checks them again with the same schema, since the browser can't be trusted, and the
backend once more. Its message shows as a toast, unless it failed with field errors, which show
under their fields instead (`errors`) until that field is edited (`clearError`, from the form's
change listener). `onSuccess` runs once it succeeds
*/
export const useServerSubmit = <Field extends string>(
  action: (formData: FormData) => Promise<FormState<Field>>,
  onSuccess?: (state: FormState<Field>) => void,
) => {
  const [pending, startTransition] = useTransition()
  const [errors, setErrors] = useState<FormState<Field>["fieldErrors"]>()

  const submit = (values: Record<string, FormValue>) =>
    new Promise<void>((resolve) =>
      startTransition(async () => {
        try {
          const state = await action(toFormData(values))
          const fieldErrors = state.fieldErrors ?? {}

          setErrors(state.fieldErrors)

          if (state.success) {
            toast.success(state.message)
            onSuccess?.(state)
          } else if (Object.keys(fieldErrors).length === 0) {
            toast.error(state.message)
          }
        } finally {
          resolve()
        }
      }),
    )

  const clearError = (name: string) =>
    setErrors((current) => {
      if (!current || !(name in current)) {
        return current
      }

      const { [name as Field]: _, ...rest } = current

      return rest as FormState<Field>["fieldErrors"]
    })

  return { submit, pending, errors, clearError }
}

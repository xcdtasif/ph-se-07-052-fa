import { z } from "zod"

import type { ApiFailure } from "@/lib/api"

// Tells password managers (Proton Pass, 1Password, LastPass, Bitwarden, Dashlane) to leave an input alone
export const PASSWORD_MANAGER_IGNORE = {
  "data-protonpass-ignore": "",
  "data-1p-ignore": "",
  "data-lpignore": "true",
  "data-bwignore": "",
  "data-form-type": "other",
} as const

/*
Spread on every input outside the login and signup forms, so password managers and the browser
don't offer to fill it or save it as a login, e.g. the phone number on a job application
*/
export const NO_AUTOFILL = { autoComplete: "off", ...PASSWORD_MANAGER_IGNORE } as const

// What a form's server action returns to the form
export type FormState<Field extends string> = {
  success: boolean
  message: string
  fieldErrors?: Partial<Record<Field, string[]>>
  // Submitted values, sent back so the form keeps them after a failed submit
  values?: Partial<Record<Field, string>>
  // Where the browser goes next, for a submit sent with fetch, where the server can't redirect
  redirectTo?: string
}

// A form state for values that failed their Zod schema: each field's messages under that field
export const invalid = <Field extends string>(
  error: z.ZodError,
  values?: FormState<Field>["values"],
): FormState<Field> => ({
  success: false,
  message: "Please fix the highlighted fields",
  fieldErrors: z.flattenError(error).fieldErrors as FormState<Field>["fieldErrors"],
  values,
})

/*
Turns a failed backend response into a form state. Each of the backend's `errors` whose path
names one of the form's fields shows under that field.
*/
export const toFormError = <Field extends string>(
  failure: ApiFailure,
  values?: FormState<Field>["values"],
): FormState<Field> => {
  const fieldErrors: Partial<Record<string, string[]>> = {}

  for (const { path, message } of failure.errors) {
    fieldErrors[path] = [...(fieldErrors[path] ?? []), message]
  }

  return {
    success: false,
    message: failure.message,
    fieldErrors: Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined,
    values,
  }
}

// A text field's value from FormData, or "" when it is missing or a file
export const formText = (formData: FormData, name: string) => {
  const value = formData.get(name)

  return typeof value === "string" ? value : ""
}

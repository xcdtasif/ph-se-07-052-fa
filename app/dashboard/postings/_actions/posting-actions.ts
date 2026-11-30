"use server"

import { refresh } from "next/cache"
import { z } from "zod"

import { authFetch } from "@/lib/auth-fetch"
import { formText, toFormError, type FormState } from "@/lib/form"
import type { JobPosting, JobPostingStatus, ReviewApplication } from "@/lib/types"

import { postingSchema, type PostingField } from "../_schemas/posting-schema"

type Values = Partial<Record<PostingField, string>>

const FIELDS: PostingField[] = [
  "title",
  "description",
  "vacancies",
  "applicationFee",
  "deadline",
  "role",
  "zoneId",
  "status",
]

const invalid = (error: z.ZodError, values: Values): FormState<PostingField> => {
  const fieldErrors: Partial<Record<PostingField, string[]>> = {}

  for (const issue of error.issues) {
    const field = issue.path[0] as PostingField
    fieldErrors[field] ??= [issue.message]
  }

  return { success: false, message: "Please fix the highlighted fields", fieldErrors, values }
}

/*
Creates a posting, or saves an edit (`posting`). An edit sends only what changed, so a field left
alone never trips a rule (a fee change once anyone has applied, reopening past the deadline). Role
and zone never change, so an edit takes them from the posting
*/
export const savePostingAction = async (
  posting: JobPosting | null,
  formData: FormData,
): Promise<FormState<PostingField>> => {
  const values = Object.fromEntries(
    FIELDS.map((field) => [field, formText(formData, field)]),
  ) as Values

  const parsed = postingSchema.safeParse({
    ...values,
    role: posting?.role ?? (values.role || undefined),
    zoneId: posting?.zone.id ?? (values.zoneId || undefined),
    status: posting ? values.status : "OPEN",
  })

  if (!parsed.success) {
    return invalid(parsed.error, values)
  }

  const data = parsed.data

  if (!posting) {
    const { status: _status, ...body } = data
    const result = await authFetch<JobPosting>("/job-postings", { method: "POST", body })

    return result.success
      ? { success: true, message: result.message }
      : toFormError<PostingField>(result, values)
  }

  const changes = Object.fromEntries(
    (["title", "description", "vacancies", "applicationFee", "deadline", "status"] as const)
      .filter((field) => data[field] !== undefined && data[field] !== posting[field])
      .map((field) => [field, data[field]]),
  )

  if (Object.keys(changes).length === 0) {
    return { success: true, message: "Nothing changed" }
  }

  const result = await authFetch<JobPosting>(`/job-postings/${encodeURIComponent(posting.id)}`, {
    method: "PATCH",
    body: changes,
  })

  if (!result.success) {
    // The backend names no field for its 409s, so put each under the field it's about
    if (result.statusCode === 409) {
      const field: PostingField = result.message.includes("fee")
        ? "applicationFee"
        : result.message.includes("Vacancies")
          ? "vacancies"
          : "deadline"

      return {
        success: false,
        message: result.message,
        fieldErrors: { [field]: [result.message] },
        values,
      }
    }

    return toFormError<PostingField>(result, values)
  }

  return { success: true, message: result.message }
}

// A deadline already passed makes reopening fail; the message says to set a new one
export const setPostingStatusAction = async (id: string, status: JobPostingStatus) => {
  const result = await authFetch<JobPosting>(`/job-postings/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: { status },
  })

  if (result.success || result.statusCode === 404) {
    refresh()
  }

  return { success: result.success, message: result.message }
}

// Refused once anyone has applied: the posting is closed instead
export const deletePostingAction = async (id: string) => {
  const result = await authFetch(`/job-postings/${encodeURIComponent(id)}`, { method: "DELETE" })

  if (result.success || result.statusCode === 404) {
    refresh()
  }

  return { success: result.success, message: result.message }
}

// Shortlist, hire or reject; a change made meanwhile (409) refreshes, so the row shows it
export const reviewApplicationAction = async (
  id: string,
  status: "SHORTLISTED" | "HIRED" | "REJECTED",
) => {
  const result = await authFetch<ReviewApplication>(
    `/applications/${encodeURIComponent(id)}/status`,
    { method: "PATCH", body: { status } },
  )

  if (result.success || result.statusCode === 409 || result.statusCode === 404) {
    refresh()
  }

  return { success: result.success, message: result.message }
}

"use server"

import { refresh, updateTag } from "next/cache"
import { z } from "zod"

import { authFetch } from "@/lib/auth-fetch"
import { formText, toFormError, type FormState } from "@/lib/form"
import { GRID_TAG } from "@/lib/grid"

import { codedSchema, namedSchema, type GridField } from "../_schemas/grid-schema"

export type GridKind = "zone" | "feeder" | "area"

// What an edit starts from; an area has no code
export type GridItem = { id: string; name: string; code?: string }

const PATHS: Record<GridKind, string> = { zone: "zones", feeder: "feeders", area: "areas" }

// What a new feeder or area belongs to
const PARENT_FIELDS = { zone: undefined, feeder: "zoneId", area: "feederId" } as const

// After a change the grid's cached lists (area and zone pickers) are stale too
const settle = ({ success, statusCode }: { success: boolean; statusCode: number }) => {
  if (success) {
    updateTag(GRID_TAG)
  }

  if (success || statusCode === 404) {
    refresh()
  }
}

/*
Adds a zone, feeder or area (`parentId` is its zone or feeder), or edits `item`, sending only the
fields that changed. A taken code or name comes back on its field
*/
export const saveGridAction = async (
  kind: GridKind,
  target: { item?: GridItem; parentId?: string },
  formData: FormData,
): Promise<FormState<GridField>> => {
  const hasCode = kind !== "area"
  const values = {
    name: formText(formData, "name"),
    ...(hasCode && { code: formText(formData, "code") }),
  }
  const parsed = (hasCode ? codedSchema : namedSchema).safeParse(values)

  if (!parsed.success) {
    return {
      success: false,
      message: "Please fix the highlighted fields",
      fieldErrors: z.flattenError(parsed.error).fieldErrors as FormState<GridField>["fieldErrors"],
      values,
    }
  }

  const { item, parentId } = target
  const fields: Record<string, string> = parsed.data

  if (item) {
    const changed = Object.fromEntries(
      Object.entries(fields).filter(([key, value]) => value !== item[key as GridField]),
    )

    if (Object.keys(changed).length === 0) {
      return { success: false, message: "Nothing changed", values }
    }

    const result = await authFetch(`/${PATHS[kind]}/${encodeURIComponent(item.id)}`, {
      method: "PATCH",
      body: changed,
    })
    settle(result)

    return result.success
      ? { success: true, message: result.message }
      : toFormError<GridField>(result, values)
  }

  const parentField = PARENT_FIELDS[kind]
  const result = await authFetch(`/${PATHS[kind]}`, {
    method: "POST",
    body: parentField ? { ...fields, [parentField]: parentId } : fields,
  })
  settle(result)

  return result.success
    ? { success: true, message: result.message }
    : toFormError<GridField>(result, values)
}

// Soft deletes it; refused while anything still depends on it, with the backend saying what
export const deleteGridAction = async (kind: GridKind, id: string) => {
  const result = await authFetch(`/${PATHS[kind]}/${encodeURIComponent(id)}`, {
    method: "DELETE",
  })
  settle(result)

  return { success: result.success, message: result.message }
}

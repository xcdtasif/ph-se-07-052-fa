"use server"

import { refresh } from "next/cache"

import { authFetch } from "@/lib/auth-fetch"
import type { Employee } from "@/lib/types"

/*
Ends an employment, keeping the user's account. Refused for an admin, or a technician with an
active job; a 404 or 409 means the row is out of date, so the list refreshes
*/
export const endEmploymentAction = async (id: string) => {
  const result = await authFetch<Employee>(`/employees/${encodeURIComponent(id)}`, {
    method: "DELETE",
  })

  if (result.success || result.statusCode === 404 || result.statusCode === 409) {
    refresh()
  }

  return { success: result.success, message: result.message }
}

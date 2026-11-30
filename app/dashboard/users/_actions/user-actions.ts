"use server"

import { refresh } from "next/cache"

import { authFetch } from "@/lib/auth-fetch"
import type { AdminUser } from "@/lib/types"

/*
Bans or unbans a user; banning also ends their sessions. Refused for an admin; a 404 or 409 means
the row is out of date, so the list refreshes
*/
export const setBannedAction = async (id: string, isBanned: boolean) => {
  const result = await authFetch<AdminUser>(`/admin/users/${encodeURIComponent(id)}/ban`, {
    method: "PATCH",
    body: { isBanned },
  })

  if (result.success || result.statusCode === 404 || result.statusCode === 409) {
    refresh()
  }

  return { success: result.success, message: result.message }
}

import "server-only"
import { cookies } from "next/headers"

import { tokenRole } from "./auth-cookies"
import {
  CONNECTION_COOKIE,
  CONNECTION_COOKIE_SECONDS,
  connectionHintOf,
  formatConnectionHint,
  parseConnectionHint,
  type ConnectionHint,
} from "./connection-hint"
import type { User } from "./types"

/*
The viewer's connection as the cookie has it, for skeletons only. A visitor has none; a logged-in
user without the cookie is taken for a connected customer, or an employee with no connection
*/
export const getConnectionHint = async (): Promise<ConnectionHint> => {
  const cookieStore = await cookies()
  const token = cookieStore.get("accessToken")?.value

  if (!token) {
    return { connected: false, openRequest: false }
  }

  return (
    parseConnectionHint(cookieStore.get(CONNECTION_COOKIE)?.value) ?? {
      connected: !tokenRole(token),
      openRequest: false,
    }
  )
}

// From a server action, at login: replaces what the last user left
export const setConnectionHint = async (user: User) => {
  ;(await cookies()).set(CONNECTION_COOKIE, formatConnectionHint(connectionHintOf(user)), {
    maxAge: CONNECTION_COOKIE_SECONDS,
    sameSite: "lax",
    path: "/",
  })
}

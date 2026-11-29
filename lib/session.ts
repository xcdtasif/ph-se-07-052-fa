import "server-only"
import { getCurrentUser } from "@/lib/auth-fetch"
import type { EmployeeRole } from "@/lib/types"

/*
What the browser needs to know about who's logged in, for the role-based parts of the UI (the
navbar's links and buttons): no email, phone or ids. null when no one is logged in, or the
session can't be read
*/
export type Session = { employeeRole: EmployeeRole | null }

export const getSession = async (): Promise<Session | null> => {
  const me = await getCurrentUser()

  return me.success ? { employeeRole: me.data.employee?.role ?? null } : null
}

import "server-only"
import { cookies } from "next/headers"

import type { DashboardView } from "./dashboard"

/*
Which side of the dashboard an employee sees: their work, or their personal pages (connection,
reports, applications, payments). Work unless they switched; logging in resets it
*/
export const VIEW_COOKIE = "dashboardView"

export const getDashboardView = async (): Promise<DashboardView> =>
  (await cookies()).get(VIEW_COOKIE)?.value === "personal" ? "personal" : "work"

// From a server action: back to work, e.g. at login
export const resetDashboardView = async () => {
  ;(await cookies()).delete({ name: VIEW_COOKIE, path: "/" })
}

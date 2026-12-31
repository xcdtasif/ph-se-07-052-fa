import type { Metadata } from "next"
import { cookies } from "next/headers"
import { Suspense } from "react"

import { ApiError } from "@/components/shared/api-error"
import { tokenRole } from "@/lib/auth-cookies"
import { getCurrentUser } from "@/lib/auth-fetch"
import { getConnectionHint } from "@/lib/connection-cookie"
import { dashboardRoleOf } from "@/lib/dashboard"
import { getDashboardView } from "@/lib/dashboard-view"

import { OverviewSkeleton, RoleOverview, RoleOverviewSkeleton } from "./_components/role-overviews"

export const metadata: Metadata = {
  title: "Dashboard",
}

/*
The figures of the side on show (the tabs above switch it), which stream in after the user.
Per-user, so it sits inside <Suspense>
*/
async function RoleDashboard() {
  const [me, view] = await Promise.all([getCurrentUser(), getDashboardView()])

  if (!me.success) {
    return <ApiError error={me} />
  }

  const role = dashboardRoleOf(me.data, view)

  return (
    <Suspense fallback={<RoleOverviewSkeleton role={role} connected={me.data.customer !== null} />}>
      <RoleOverview user={me.data} role={role} />
    </Suspense>
  )
}

/*
Shows the role's own cards while the user loads, by the role in the token's cookie and the
connection's, so they're there before the API answers. Only the skeleton goes by them; the overview
reads the user
*/
async function OverviewShape() {
  const [cookieStore, view, { connected }] = await Promise.all([
    cookies(),
    getDashboardView(),
    getConnectionHint(),
  ])
  const token = cookieStore.get("accessToken")?.value
  const employeeRole = token ? tokenRole(token) : undefined
  const role =
    employeeRole === "ADMIN" || view === "work" ? (employeeRole ?? "PERSONAL") : "PERSONAL"

  return (
    <Suspense fallback={<RoleOverviewSkeleton role={role} connected={connected} />}>
      <RoleDashboard />
    </Suspense>
  )
}

// The status emails link here
export default function DashboardPage() {
  return (
    <section className="flex flex-col gap-6">
      <Suspense fallback={<OverviewSkeleton />}>
        <OverviewShape />
      </Suspense>
    </section>
  )
}

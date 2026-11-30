import type { Metadata } from "next"
import { Suspense } from "react"

import { ApiError } from "@/components/shared/api-error"
import { Loader } from "@/components/shared/loader"
import { getCurrentUser } from "@/lib/auth-fetch"
import { dashboardRoleOf } from "@/lib/dashboard"
import { getDashboardView } from "@/lib/dashboard-view"

import { RoleOverview } from "./_components/role-overviews"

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
    <Suspense fallback={<Loader />}>
      <RoleOverview user={me.data} role={role} />
    </Suspense>
  )
}

// The status emails link here
export default function DashboardPage() {
  return (
    <section className="flex flex-col gap-6">
      {/* Each role's overview differs; its own skeleton follows once the role is known */}
      <Suspense fallback={<Loader />}>
        <RoleDashboard />
      </Suspense>
    </section>
  )
}

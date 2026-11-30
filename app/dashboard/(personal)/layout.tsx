import { redirect } from "next/navigation"
import { Suspense } from "react"

import { getCurrentUser } from "@/lib/auth-fetch"
import { isAdmin } from "@/lib/dashboard"

// An admin has no personal side (they can't hold a connection), so is sent to their dashboard
async function AdminRedirect() {
  const me = await getCurrentUser()

  if (me.success && isAdmin(me.data)) {
    redirect("/dashboard")
  }

  return null
}

/*
The personal pages: connection, outage reports and applications. Payments sits outside, since an
admin sees every payment there
*/
export default function PersonalLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <>
      {/* Reads the session, so it sits inside <Suspense> */}
      <Suspense fallback={null}>
        <AdminRedirect />
      </Suspense>
      {children}
    </>
  )
}

import { redirect } from "next/navigation"

import { getCurrentUser } from "@/lib/auth-fetch"

/*
Sends an active employee to their dashboard from a page meant for applicants, such as the jobs
list: employees can't apply. Renders nothing; it reads the session, so it sits inside <Suspense>
*/
export async function EmployeeRedirect() {
  const me = await getCurrentUser()

  if (me.success && me.data.employee) {
    redirect("/dashboard")
  }

  return null
}

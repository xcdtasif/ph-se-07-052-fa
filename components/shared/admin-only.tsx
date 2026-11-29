import type { ReactNode } from "react"

import { ApiError } from "@/components/shared/api-error"
import { getCurrentUser } from "@/lib/auth-fetch"
import { isAdmin } from "@/lib/dashboard"

/*
For an admin page whose data is public (the fees, the grid), or whose filters render before the
list: anyone else sees the refusal the backend gives on its admin-only endpoints, in place of the
whole page. Reads the session, so it sits inside <Suspense>
*/
export async function AdminOnly({ children }: { children: ReactNode }) {
  const me = await getCurrentUser()

  if (!me.success) {
    return <ApiError error={me} />
  }

  if (!isAdmin(me.data)) {
    return (
      <ApiError
        error={{
          success: false,
          statusCode: 403,
          message: "You don't have permission to do this",
          errors: [],
        }}
      />
    )
  }

  return children
}

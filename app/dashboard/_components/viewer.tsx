import { cookies } from "next/headers"
import type { ReactNode } from "react"

import { tokenRole } from "@/lib/auth-cookies"

/*
Says in the page's markup whether an admin is looking, for the skeletons below to pick a shape by.
The role is read from the access token's cookie, so it's there at once, before the API answers;
only a hint for the layout, as the pages and the backend check the role themselves. It sits in the
dashboard's layout, so it's already there when moving between pages. Reads cookies, so it sits
inside <Suspense>
*/
export async function ViewerHint() {
  const token = (await cookies()).get("accessToken")?.value
  const isAdmin = Boolean(token) && tokenRole(token ?? "") === "ADMIN"

  return <span hidden data-viewer={isAdmin ? "admin" : "other"} />
}

/*
Two shapes of one skeleton, an admin's and everyone else's. Both are in the prerendered page, and
the hint shows one; until it arrives neither shows, so a wrong one never does
*/
export function ByViewer({ admin, other }: { admin: ReactNode; other: ReactNode }) {
  return (
    <>
      <div className="hidden group-has-[[data-viewer=admin]]/dashboard:contents">{admin}</div>
      <div className="hidden group-has-[[data-viewer=other]]/dashboard:contents">{other}</div>
    </>
  )
}

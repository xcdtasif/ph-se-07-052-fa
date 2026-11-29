"use client"

import { useRouter } from "next/navigation"

import { safeRedirectPath } from "@/lib/redirect"

/*
Goes, once the user is logged in, to the page in `?redirectTo=` (set by the proxy when it sent
them to log in, or by the Log in and Sign up links) or to the home page. The query is read from
`window.location` at that moment so the form doesn't need `useSearchParams`, which would keep it
out of the prerendered page.
*/
export const useAfterLogin = () => {
  const router = useRouter()

  return () =>
    router.push(safeRedirectPath(new URLSearchParams(window.location.search).get("redirectTo")))
}

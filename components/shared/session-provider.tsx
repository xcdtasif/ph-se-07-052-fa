"use client"

import { createContext, use, type ReactNode } from "react"

import type { Session } from "@/lib/session"

/*
The app's global session state. The root layout starts reading the session once per request and
hands the promise down without waiting, so the page's static parts render at once; a component
that needs it calls useSession(), which waits for it, so it sits inside <Suspense>. Logging in
or out re-renders the layout, which brings a new promise
*/
const SessionContext = createContext<Promise<Session | null> | null>(null)

export function SessionProvider({
  session,
  children,
}: {
  session: Promise<Session | null>
  children: ReactNode
}) {
  return <SessionContext value={session}>{children}</SessionContext>
}

// The logged-in user's session, or null for a visitor
export function useSession() {
  const session = use(SessionContext)

  if (!session) {
    throw new Error("useSession must be used inside SessionProvider")
  }

  return use(session)
}

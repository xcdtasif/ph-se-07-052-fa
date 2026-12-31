import { Suspense } from "react"

import { PageHeader } from "@/components/shared/page-header"
import { getCurrentUser } from "@/lib/auth-fetch"
import { sidesOf } from "@/lib/dashboard"
import { getDashboardView } from "@/lib/dashboard-view"

import { DashboardHeader, DashboardHeaderSkeleton } from "./_components/dashboard-tabs"
import { ViewerHint } from "./_components/viewer"

// The heading and tabs for this user's sides; reads the session and the saved side, so it sits in <Suspense>
async function Header() {
  const [me, view] = await Promise.all([getCurrentUser(), getDashboardView()])

  // The page shows why the user couldn't be read; the tabs' row keeps its place
  return me.success ? (
    <DashboardHeader sides={sidesOf(me.data)} savedView={view} />
  ) : (
    <div className="flex flex-col gap-4">
      <PageHeader title="Dashboard" />
      <div className="border-foreground/25 h-10.25 border-b" />
    </div>
  )
}

/*
Every dashboard page under one heading and row of tabs, which stay put while the pages below
change. The tab marks the page, so pages have no heading of their own
*/
export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <div className="group/dashboard flex flex-col gap-6">
      <Suspense>
        <ViewerHint />
      </Suspense>
      <Suspense fallback={<DashboardHeaderSkeleton />}>
        <Header />
      </Suspense>
      {children}
    </div>
  )
}

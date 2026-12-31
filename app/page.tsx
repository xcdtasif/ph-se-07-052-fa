import { Briefcase } from "lucide-react"
import { cookies } from "next/headers"
import Link from "next/link"
import { Suspense } from "react"

import { RoleOverview, RoleOverviewSkeleton } from "@/app/dashboard/_components/role-overviews"
import { ApiError } from "@/components/shared/api-error"
import { EmptyState } from "@/components/shared/empty-state"
import { JobGrid, JobGridSkeleton } from "@/components/shared/job-grid"
import { SkeletonText } from "@/components/shared/skeleton-text"
import { buttonVariants } from "@/components/ui/button"
import { tokenRole } from "@/lib/auth-cookies"
import { getCurrentUser } from "@/lib/auth-fetch"
import { getConnectionHint } from "@/lib/connection-cookie"
import { assignedHref, zoneReportsHref } from "@/lib/dashboard"
import { getZones } from "@/lib/grid"
import { getOpenJobPostings } from "@/lib/jobs"
import { ROLE_LABELS } from "@/lib/roles"
import { CONNECTION_HREF } from "@/lib/service-requests"
import type { EmployeeRole } from "@/lib/types"

import { AreaStatus } from "./_components/area-status"
import { HeroFrame, HeroSkeleton, outlineButton, primaryButton } from "./_components/hero"
import { OutageChart, OutageChartSkeleton } from "./_components/outage-chart"
import { ActiveOutagesSkeleton, RightNow } from "./_components/right-now"
import { TodaySkeleton, ZonesToday } from "./_components/today-timeline"

const FEATURED_COUNT = 3

async function LatestJobs() {
  const result = await getOpenJobPostings()

  // Only this section shows the failure; the rest of the home page still works
  if (!result.success) {
    return <ApiError error={result} />
  }

  // The nearest deadlines first
  const postings = result.data.slice(0, FEATURED_COUNT)

  if (postings.length === 0) {
    return <EmptyState icon={Briefcase} message="No open jobs right now. Check back soon." />
  }

  return <JobGrid postings={postings} />
}

const smallOutlineButton = buttonVariants({ variant: "outline", size: "sm", className: "text-sm" })

// An employee's first job of the day: their queue, or for an admin the company's figures
const ROLE_ACTIONS: Record<EmployeeRole, { href: string; label: string }> = {
  TECHNICIAN: { href: assignedHref(), label: "Assigned outages" },
  ZONE_MANAGER: { href: zoneReportsHref("PENDING"), label: "Review outage reports" },
  ADMIN: { href: "/dashboard/analytics", label: "View analytics" },
}

// What an employee's day is about, over their queue's button; a Zone Manager's names their zone
const EMPLOYEE_HEROES: Record<EmployeeRole, (zone: string) => { title: string; text: string }> = {
  TECHNICIAN: () => ({
    title: "Your outages, start to fix",
    text: "Start work on the outages assigned to you, and mark the power back on once it's fixed.",
  }),
  ZONE_MANAGER: (zone) => ({
    title: `Keep ${zone} running`,
    text: "Review outage reports, send technicians and confirm the week's load shedding.",
  }),
  ADMIN: () => ({
    title: "Run GridLine from one place",
    text: "Hire the crews, keep the grid and fees current, and watch how fast outages get fixed.",
  }),
}

// The heading over an employee's figures
const WORK_TITLES: Record<EmployeeRole, string> = {
  TECHNICIAN: "Your work",
  ZONE_MANAGER: "Your zone",
  ADMIN: "The company",
}

const TAGLINE = "Power outages, tracked to the fix"
const PITCH =
  "Follow outages in your area until the power is back, and join the crews who keep the lights on."

/*
The hero for whoever is looking. A connected customer sees the power in their area; an employee
sees what their role's day is about, with their queue and their dashboard (they can't apply), over
their last two weeks of outages; anyone else checks their area's load shedding or gets connected,
over today's in every zone. Reads the session, so it sits inside <Suspense>
*/
async function Hero() {
  const me = await getCurrentUser()
  const user = me.success ? me.data : null

  if (user?.employee) {
    const { role, zoneId } = user.employee
    const action = ROLE_ACTIONS[role]
    const zones = zoneId ? await getZones() : null
    const zone = zones?.success ? zones.data.find(({ id }) => id === zoneId)?.name : undefined
    const hero = EMPLOYEE_HEROES[role](zone ?? "your zone")

    return (
      <div>
        <HeroFrame
          eyebrow={zone ? `${ROLE_LABELS[role]} · ${zone}` : ROLE_LABELS[role]}
          title={hero.title}
          text={hero.text}
        >
          <Link href={action.href} className={primaryButton}>
            {action.label}
          </Link>
          <Link href="/dashboard" className={outlineButton}>
            Open dashboard
          </Link>
        </HeroFrame>
        <Suspense fallback={<OutageChartSkeleton role={role} />}>
          <OutageChart role={role} />
        </Suspense>
      </div>
    )
  }

  if (user?.customer) {
    return <AreaStatus areaId={user.customer.areaId} />
  }

  return (
    <div>
      <HeroFrame title={TAGLINE} text={PITCH}>
        <Link href="/schedules" className={primaryButton}>
          Check your area
        </Link>
        <Link href={CONNECTION_HREF} className={outlineButton}>
          Get connected
        </Link>
      </HeroFrame>
      <Suspense fallback={<TodaySkeleton />}>
        <ZonesToday />
      </Suspense>
    </div>
  )
}

/*
Who's looking, by the token's and connection's cookies: known before the API answers, so only
skeletons go by it. Someone with no connection gets the visitor's page
*/
const getViewer = async () => {
  const [cookieStore, { connected }] = await Promise.all([cookies(), getConnectionHint()])
  const token = cookieStore.get("accessToken")?.value

  return (token && tokenRole(token)) || (connected ? "CUSTOMER" : "VISITOR")
}

// Shows the viewer's own hero shape while the user loads
async function HeroShape() {
  const viewer = await getViewer()

  return (
    <Suspense fallback={<HeroSkeleton viewer={viewer} />}>
      <Hero />
    </Suspense>
  )
}

/*
Below the hero: an employee's figures for their role, the ones on their dashboard, each opening
its list. Anyone else gets the outages open right now, then the jobs closing soon (jobs aren't for
employees, whose job pages send them to their dashboard)
*/
async function BelowHero() {
  const me = await getCurrentUser()
  const employee = me.success ? me.data.employee : null

  if (!me.success || !employee) {
    return (
      <>
        <RightNow />
        <JobsSection />
      </>
    )
  }

  return (
    <section aria-labelledby="work-heading" className="flex flex-col gap-6">
      {/* No dashboard link here: the hero's "Open dashboard" sits just above */}
      <h2 id="work-heading" className="text-2xl font-semibold tracking-tight">
        {WORK_TITLES[employee.role]}
      </h2>
      <Suspense fallback={<RoleOverviewSkeleton role={employee.role} />}>
        <RoleOverview user={me.data} role={employee.role} />
      </Suspense>
    </section>
  )
}

function JobsSection() {
  return (
    <section aria-labelledby="jobs-heading" className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h2 id="jobs-heading" className="text-2xl font-semibold tracking-tight">
          Jobs closing soon
        </h2>
        <Link href="/jobs" className={smallOutlineButton}>
          View all
        </Link>
      </div>
      <Suspense fallback={<JobGridSkeleton count={FEATURED_COUNT} />}>
        <LatestJobs />
      </Suspense>
    </section>
  )
}

// A section's heading over a row of cards, which is what comes first for a visitor
function BelowHeroSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <SkeletonText className="w-52 text-2xl" />
      <ActiveOutagesSkeleton />
    </div>
  )
}

// The same for what's below: an employee's own cards, or the outages everyone else gets
async function BelowHeroShape() {
  const viewer = await getViewer()

  return (
    <Suspense
      fallback={
        viewer === "VISITOR" || viewer === "CUSTOMER" ? (
          <BelowHeroSkeleton />
        ) : (
          <div className="flex flex-col gap-6">
            <h2 className="text-2xl font-semibold tracking-tight">{WORK_TITLES[viewer]}</h2>
            <RoleOverviewSkeleton role={viewer} />
          </div>
        )
      }
    >
      <BelowHero />
    </Suspense>
  )
}

export default function HomePage() {
  return (
    <div className="flex flex-col gap-16">
      <Suspense fallback={<HeroSkeleton />}>
        <HeroShape />
      </Suspense>

      {/* Who's looking decides what's here (a visitor's outages and jobs, or an employee's figures) */}
      <Suspense fallback={<BelowHeroSkeleton />}>
        <BelowHeroShape />
      </Suspense>
    </div>
  )
}

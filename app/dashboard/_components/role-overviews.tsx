import {
  Ban,
  Briefcase,
  CircleCheck,
  CircleDot,
  Clock,
  Hammer,
  Link2,
  ListChecks,
  MapPin,
  Network,
  ShieldCheck,
  UserCog,
  Users,
  Wallet,
  Wrench,
  X,
  Zap,
} from "lucide-react"
import type { ReactNode } from "react"

import { ApiError } from "@/components/shared/api-error"
import { LoadingArea } from "@/components/shared/loading-area"
import type { ApiFailure } from "@/lib/api"
import { authFetch } from "@/lib/auth-fetch"
import { connectionHintOf, type ConnectionHint } from "@/lib/connection-hint"
import {
  allPaymentsHref,
  applicationsHref,
  assignedHref,
  employeesHref,
  postingsHref,
  reportsHref,
  usersHref,
  zoneOutagesHref,
  zoneReportsHref,
  zoneRequestsHref,
  zoneScheduleHref,
  type DashboardRole,
} from "@/lib/dashboard"
import { dhakaDayOf, shiftDay } from "@/lib/dhaka"
import { formatBdt } from "@/lib/format"
import { CONNECTION_HREF, SERVICE_REQUEST_LABELS } from "@/lib/service-requests"
import type { AdminStats, Schedule, ServiceRequest, User } from "@/lib/types"

import { count, NeedsYou, NeedsYouSkeleton, type Need } from "./needs-you"
import { RememberConnection } from "./remember-connection"
import { skeletonValues, StatSections, type StatSection } from "./stat-cards"

const GRID_HREF = "/dashboard/grid"

/*
Each role's figures on `/dashboard`. A figure opens its list, filtered to what it counts, where
there's one; the rest (like active outages, which no dashboard list shows) are plain cards
*/
const SECTIONS: Record<DashboardRole, StatSection<string>[]> = {
  PERSONAL: [
    {
      title: "Applications",
      stats: [
        {
          key: "unpaid",
          label: "Waiting for the fee",
          icon: Wallet,
          note: "Pay the fee to send them for review",
          href: applicationsHref("PAYMENT_PENDING"),
        },
        {
          key: "submitted",
          label: "Submitted",
          icon: Clock,
          note: "Paid, waiting for review",
          href: applicationsHref("SUBMITTED"),
        },
        {
          key: "shortlisted",
          label: "Shortlisted",
          icon: ListChecks,
          note: "On the shortlist, one step from a hire",
          href: applicationsHref("SHORTLISTED"),
        },
      ],
    },
    {
      title: "Outage reports",
      stats: [
        {
          key: "pending",
          label: "Pending",
          icon: CircleDot,
          note: "Waiting for the Zone Manager",
          href: reportsHref("PENDING"),
        },
        {
          key: "linked",
          label: "Confirmed",
          icon: Zap,
          note: "Part of a confirmed outage",
          href: reportsHref("LINKED"),
        },
        {
          key: "dismissed",
          label: "Dismissed",
          icon: X,
          note: "Not an outage, with the reason",
          href: reportsHref("DISMISSED"),
        },
      ],
    },
  ],
  TECHNICIAN: [
    {
      title: "Your outages",
      stats: [
        {
          key: "assigned",
          label: "Assigned",
          icon: Wrench,
          note: "Waiting for you to start work",
          href: assignedHref("ASSIGNED"),
        },
        {
          key: "inProgress",
          label: "In progress",
          icon: Hammer,
          note: "Being fixed now",
          href: assignedHref("IN_PROGRESS"),
        },
        {
          key: "restored",
          label: "Restored",
          icon: CircleCheck,
          note: "Power back on",
          href: assignedHref("RESTORED"),
        },
      ],
    },
  ],
  ZONE_MANAGER: [
    {
      title: "Outages in your zone",
      stats: [
        {
          key: "confirmed",
          label: "Unassigned",
          icon: Zap,
          note: "Confirmed, needing a technician",
          href: zoneOutagesHref("CONFIRMED"),
        },
        {
          key: "assigned",
          label: "Assigned",
          icon: Wrench,
          note: "Waiting for the technician",
          href: zoneOutagesHref("ASSIGNED"),
        },
        {
          key: "inProgress",
          label: "In progress",
          icon: Hammer,
          note: "Being fixed now",
          href: zoneOutagesHref("IN_PROGRESS"),
        },
      ],
    },
    {
      title: "Outage reports",
      stats: [
        {
          key: "pending",
          label: "Pending",
          icon: CircleDot,
          note: "Waiting for you to confirm or dismiss",
          href: zoneReportsHref("PENDING"),
        },
        {
          key: "linked",
          label: "Linked",
          icon: Link2,
          note: "Part of a confirmed outage",
          href: zoneReportsHref("LINKED"),
        },
        {
          key: "dismissed",
          label: "Dismissed",
          icon: X,
          note: "Not an outage",
          href: zoneReportsHref("DISMISSED"),
        },
      ],
    },
    {
      title: "Service requests",
      stats: [
        {
          key: "pendingRequests",
          label: "Pending",
          icon: CircleDot,
          note: "Waiting for you to approve or reject",
          href: zoneRequestsHref("PENDING"),
        },
        {
          key: "approvedRequests",
          label: "Approved",
          icon: Wallet,
          note: "Waiting for the customer's fee",
          href: zoneRequestsHref("APPROVED"),
        },
        {
          key: "completedRequests",
          label: "Done",
          icon: CircleCheck,
          note: "Paid and applied",
          href: zoneRequestsHref("COMPLETED"),
        },
      ],
    },
  ],
  ADMIN: [
    {
      title: "Users",
      stats: [
        { key: "users", label: "All", icon: Users, note: "Every account", href: usersHref() },
        {
          key: "customers",
          label: "Customers",
          icon: MapPin,
          note: "With an electricity connection",
          href: usersHref({ role: "CUSTOMER" }),
        },
        {
          key: "banned",
          label: "Banned",
          icon: Ban,
          note: "Locked out until they're unbanned",
          href: usersHref({ isBanned: "true" }),
        },
      ],
    },
    {
      title: "Staff",
      stats: [
        {
          key: "admins",
          label: "Admins",
          icon: ShieldCheck,
          note: "Running the company",
          href: employeesHref({ role: "ADMIN" }),
        },
        {
          key: "zoneManagers",
          label: "Zone Managers",
          icon: UserCog,
          note: "One per zone",
          href: employeesHref({ role: "ZONE_MANAGER" }),
        },
        {
          key: "technicians",
          label: "Technicians",
          icon: Wrench,
          note: "Fixing outages in their zone",
          href: employeesHref({ role: "TECHNICIAN" }),
        },
      ],
    },
    {
      title: "Grid",
      stats: [
        {
          key: "zones",
          label: "Zones",
          icon: Network,
          note: "Each with its own staff",
          href: GRID_HREF,
        },
        {
          key: "feeders",
          label: "Feeders",
          icon: Zap,
          note: "Lines that supply the areas",
          href: GRID_HREF,
        },
        {
          key: "areas",
          label: "Areas",
          icon: MapPin,
          note: "Where customers live",
          href: GRID_HREF,
        },
      ],
    },
    {
      title: "Outages",
      stats: [
        { key: "active", label: "Active", icon: Zap, note: "Not restored yet" },
        {
          key: "pendingReports",
          label: "Pending reports",
          icon: CircleDot,
          note: "Waiting for a Zone Manager",
        },
        { key: "restored", label: "Restored", icon: CircleCheck, note: "Power back on" },
      ],
    },
    {
      title: "Hiring",
      stats: [
        {
          key: "openPostings",
          label: "Open postings",
          icon: Briefcase,
          note: "Taking applications",
          href: postingsHref("OPEN"),
        },
        { key: "inReview", label: "In review", icon: ListChecks, note: "Submitted or shortlisted" },
        {
          key: "collected",
          label: "Fees collected",
          icon: Wallet,
          note: "From completed payments",
          href: allPaymentsHref({ status: "COMPLETED" }),
        },
      ],
    },
  ],
}

// Reports need a connection, so a user without one sees only their applications
const sectionsOf = (role: DashboardRole, connected: boolean) =>
  role === "PERSONAL" && !connected
    ? SECTIONS.PERSONAL.filter(({ title }) => title !== "Outage reports")
    : SECTIONS[role]

type Loaded =
  | { values: Record<string, ReactNode>; needs: Need[]; connection?: ConnectionHint }
  | { failure: ApiFailure }

// Each list's total, from a page of one, under the same keys; or the first failure
const totalsOf = async (
  paths: Record<string, string>,
): Promise<{ values: Record<string, number> } | { failure: ApiFailure }> => {
  const results = await Promise.all(
    Object.values(paths).map((path) =>
      authFetch<unknown[]>(`${path}${path.includes("?") ? "&" : "?"}limit=1`),
    ),
  )
  const values: Record<string, number> = {}

  for (const [index, key] of Object.keys(paths).entries()) {
    const result = results[index]

    if (!result.success) {
      return { failure: result }
    }

    values[key] = result.meta?.total ?? result.data.length
  }

  return { values }
}

// The admin's figures, all from one stats call
const adminValues = async (): Promise<Loaded> => {
  const result = await authFetch<AdminStats>("/admin/stats")

  if (!result.success) {
    return { failure: result }
  }

  const { users, grid, outages, reports, hiring, payments } = result.data
  const inReview = hiring.applications.SUBMITTED + hiring.applications.SHORTLISTED
  const needs: Need[] = []

  // Only what's the admin's to do: outage reports are each zone's Zone Manager's
  if (inReview > 0) {
    needs.push({
      text: `${count(inReview, "paid application")} to review`,
      href: postingsHref(),
    })
  }

  return {
    needs,
    values: {
      ...users,
      users: users.total,
      ...grid,
      active: outages.active,
      pendingReports: reports.PENDING,
      restored: outages.byStatus.RESTORED,
      openPostings: hiring.openPostings,
      inReview,
      collected: formatBdt(payments.collected),
    },
  }
}

// One line per figure above zero
const needsFrom = (
  values: Record<string, number>,
  lines: [string, (n: number) => string, string][],
) =>
  lines.flatMap(([key, text, href]) => (values[key] > 0 ? [{ text: text(values[key]), href }] : []))

const zoneManagerValues = async (user: User): Promise<Loaded> => {
  const zoneId = user.employee?.zoneId
  const outages = `/outages?zoneId=${zoneId}`
  const today = dhakaDayOf(new Date())
  const [totals, schedule] = await Promise.all([
    totalsOf({
      confirmed: `${outages}&status=CONFIRMED`,
      assigned: `${outages}&status=ASSIGNED`,
      inProgress: `${outages}&status=IN_PROGRESS`,
      pending: "/outage-reports?status=PENDING",
      linked: "/outage-reports?status=LINKED",
      dismissed: "/outage-reports?status=DISMISSED",
      pendingRequests: "/service-requests?status=PENDING",
      approvedRequests: "/service-requests?status=APPROVED",
      completedRequests: "/service-requests?status=COMPLETED",
    }),
    // The week ahead, the schedule page's default
    authFetch<Schedule>(`/schedules?zoneId=${zoneId}&from=${today}&to=${shiftDay(today, 6)}`),
  ])

  if ("failure" in totals) {
    return totals
  }

  if (!schedule.success) {
    return { failure: schedule }
  }

  const tentativeDays = new Set(
    schedule.data.slots
      .filter(({ status }) => status === "TENTATIVE")
      .map(({ startsAt }) => dhakaDayOf(startsAt)),
  ).size
  const needs = needsFrom(totals.values, [
    ["pending", (n) => `${count(n, "outage report")} to review`, zoneReportsHref("PENDING")],
    [
      "confirmed",
      (n) => `${count(n, "outage")} needing a technician`,
      zoneOutagesHref("CONFIRMED"),
    ],
    [
      "pendingRequests",
      (n) => `${count(n, "service request")} to approve`,
      zoneRequestsHref("PENDING"),
    ],
  ])

  if (tentativeDays > 0) {
    needs.push({
      text: `${count(tentativeDays, "day")} of tentative slots to confirm`,
      href: zoneScheduleHref(),
    })
  }

  return { values: totals.values, needs }
}

const technicianValues = async (): Promise<Loaded> => {
  const totals = await totalsOf({
    assigned: "/outages/assigned?status=ASSIGNED",
    inProgress: "/outages/assigned?status=IN_PROGRESS",
    restored: "/outages/assigned?status=RESTORED",
  })

  if ("failure" in totals) {
    return totals
  }

  return {
    values: totals.values,
    needs: needsFrom(totals.values, [
      [
        "assigned",
        (n) => `${count(n, "outage")} waiting for you to start`,
        assignedHref("ASSIGNED"),
      ],
      ["inProgress", (n) => `${count(n, "outage")} in progress`, assignedHref("IN_PROGRESS")],
    ]),
  }
}

// Their figures, plus their newest service request: an open one is always the newest
const personalValues = async (user: User): Promise<Loaded> => {
  const [totals, latest] = await Promise.all([
    totalsOf({
      unpaid: "/applications/me?status=PAYMENT_PENDING",
      submitted: "/applications/me?status=SUBMITTED",
      shortlisted: "/applications/me?status=SHORTLISTED",
      ...(user.customer && {
        pending: "/outage-reports/me?status=PENDING",
        linked: "/outage-reports/me?status=LINKED",
        dismissed: "/outage-reports/me?status=DISMISSED",
      }),
    }),
    authFetch<ServiceRequest[]>("/service-requests/me?limit=1"),
  ])

  if ("failure" in totals) {
    return totals
  }

  if (!latest.success) {
    return { failure: latest }
  }

  const request = latest.data[0]
  const needs: Need[] = []

  // Approved with a fee: paying it applies the change
  if (request?.status === "APPROVED" && request.fee) {
    needs.push({
      text: `Pay ${formatBdt(request.fee)} for your ${SERVICE_REQUEST_LABELS[request.type].toLowerCase()}`,
      href: CONNECTION_HREF,
    })
  }

  needs.push(
    ...needsFrom(totals.values, [
      [
        "unpaid",
        (n) => `Pay the fee for ${count(n, "job application")}`,
        applicationsHref("PAYMENT_PENDING"),
      ],
    ]),
  )

  return { values: totals.values, needs, connection: connectionHintOf(user, request) }
}

const loadValues = (user: User, role: DashboardRole): Promise<Loaded> => {
  switch (role) {
    case "ADMIN":
      return adminValues()
    case "ZONE_MANAGER":
      return zoneManagerValues(user)
    case "TECHNICIAN":
      return technicianValues()
    case "PERSONAL":
      return personalValues(user)
  }
}

// Per-user, uncached: reads cookies, so it sits inside <Suspense>
export async function RoleOverview({ user, role }: { user: User; role: DashboardRole }) {
  const loaded = await loadValues(user, role)

  if ("failure" in loaded) {
    return <ApiError error={loaded.failure} />
  }

  return (
    <div className="flex flex-col gap-10">
      {loaded.connection && <RememberConnection hint={loaded.connection} />}
      <NeedsYou needs={loaded.needs} />
      <StatSections sections={sectionsOf(role, user.customer !== null)} values={loaded.values} />
    </div>
  )
}

// The role's own cards, their figures still loading; `connected` decides the personal side's
export function RoleOverviewSkeleton({
  role,
  connected = true,
}: {
  role: DashboardRole
  connected?: boolean
}) {
  const sections = sectionsOf(role, connected)

  return (
    <LoadingArea className="flex flex-col gap-10">
      <NeedsYouSkeleton />
      <StatSections
        sections={sections}
        values={skeletonValues(sections.flatMap(({ stats }) => stats))}
      />
    </LoadingArea>
  )
}

// Before the role is known; the height keeps the footer from showing and moving
export function OverviewSkeleton() {
  return (
    <LoadingArea className="min-h-dvh">
      <NeedsYouSkeleton />
    </LoadingArea>
  )
}

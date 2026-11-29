import type {
  ApplicationStatus,
  AuditAction,
  AuditEntityType,
  EmployeeRole,
  JobPostingStatus,
  OutageReportStatus,
  OutageStatus,
  PaymentStatus,
  ServiceRequestStatus,
  User,
  UserRole,
} from "./types"

export type DashboardSection = {
  href: string
  label: string
}

/*
Whose pages the dashboard shows. A Technician or Zone Manager sees their job's (work) or switches to
their personal pages; an admin only has work ones, as an admin can't hold a connection; everyone
else only has personal ones, which are where a connection is requested
*/
export type DashboardRole = EmployeeRole | "PERSONAL"

export type DashboardView = "work" | "personal"

export const dashboardRoleOf = (user: User, view: DashboardView): DashboardRole =>
  isAdmin(user) ? "ADMIN" : ((view === "work" ? user.employee?.role : undefined) ?? "PERSONAL")

export const isAdmin = (user: User) => user.employee?.role === "ADMIN"

// A Technician or Zone Manager has a work side and a personal one to switch between
const hasViewSwitch = (user: User) => Boolean(user.employee) && !isAdmin(user)

/*
Each role's dashboard pages, the tabs across every dashboard page, by priority: the daily work
first, then what's checked now and then, then setup and history. A Zone Manager triages reports
into outages and confirms the week's load shedding; an Admin hires and staffs before touching the
grid or fees; a customer mostly reports outages
*/
const DASHBOARD_SECTIONS: Record<DashboardRole, DashboardSection[]> = {
  PERSONAL: [
    { href: "/dashboard/reports", label: "Outage reports" },
    { href: "/dashboard/connection", label: "Connection" },
    { href: "/dashboard/payments", label: "Payments" },
    { href: "/dashboard/applications", label: "Applications" },
  ],
  TECHNICIAN: [{ href: "/dashboard/assigned", label: "Assigned outages" }],
  ZONE_MANAGER: [
    { href: "/dashboard/zone-reports", label: "Outage reports" },
    { href: "/dashboard/zone-outages", label: "Outages" },
    { href: "/dashboard/schedule", label: "Schedules" },
    { href: "/dashboard/requests", label: "Service requests" },
    { href: "/dashboard/customers", label: "Customers" },
    { href: "/dashboard/analytics", label: "Analytics" },
  ],
  ADMIN: [
    { href: "/dashboard/postings", label: "Job postings" },
    { href: "/dashboard/employees", label: "Employees" },
    { href: "/dashboard/users", label: "Users" },
    { href: "/dashboard/analytics", label: "Analytics" },
    { href: "/dashboard/payments", label: "Payments" },
    { href: "/dashboard/grid", label: "Grid" },
    { href: "/dashboard/fees", label: "Service fees" },
    { href: "/dashboard/logs", label: "Audit log" },
  ],
}

// Whether a dashboard page (or one below it, like a posting's applications) is this section's
export const isSectionPath = (href: string, pathname: string) =>
  pathname === href || pathname.startsWith(`${href}/`)

/*
Whether a user with this employee role (null for a non-employee) may open a dashboard page, from
the sections above: a page listed for a role is that role's, and a personal one is everyone's but
an admin's. A page no section lists, like /dashboard itself, is open to everyone logged in. The
proxy uses it to send a user to their own dashboard; each page and the backend still check
*/
export const canOpen = (role: EmployeeRole | null, pathname: string) => {
  const owners = (Object.keys(DASHBOARD_SECTIONS) as DashboardRole[]).filter((owner) =>
    DASHBOARD_SECTIONS[owner].some(({ href }) => isSectionPath(href, pathname)),
  )

  return (
    owners.length === 0 ||
    owners.some((owner) => owner === role || (owner === "PERSONAL" && role !== "ADMIN"))
  )
}

// Reports need a connection's area, so a user without one doesn't get that tab
const sectionsOf = (user: User, role: DashboardRole) =>
  role === "PERSONAL" && !user.customer
    ? DASHBOARD_SECTIONS.PERSONAL.filter(({ href }) => href !== "/dashboard/reports")
    : DASHBOARD_SECTIONS[role]

// One side of a user's dashboard: which view it is (null when there's no other) and its pages
export type DashboardSide = { view: DashboardView | null; sections: DashboardSection[] }

// A Technician or Zone Manager has work and personal sides; anyone else has one
export const sidesOf = (user: User): DashboardSide[] =>
  hasViewSwitch(user)
    ? (["work", "personal"] as const).map((view) => ({
        view,
        sections: sectionsOf(user, dashboardRoleOf(user, view)),
      }))
    : [{ view: null, sections: sectionsOf(user, dashboardRoleOf(user, "work")) }]

// A page's URL with these query params, leaving out empty ones and page 1
export const queryHref = (path: string, params: Record<string, string | undefined>, page = 1) => {
  const query = new URLSearchParams()

  for (const [key, value] of Object.entries(params)) {
    if (value) {
      query.set(key, value)
    }
  }

  if (page > 1) {
    query.set("page", String(page))
  }

  const text = query.toString()

  return text ? `${path}?${text}` : path
}

// A list page's URL for a status filter (all when undefined) and page
const listHref = (path: string, status?: string, page?: number) => queryHref(path, { status }, page)

export const applicationsHref = (status?: ApplicationStatus, page?: number) =>
  listHref("/dashboard/applications", status, page)

export const reportsHref = (status?: OutageReportStatus, page?: number) =>
  listHref("/dashboard/reports", status, page)

// A technician's outages are only ever assigned to them, so never unassigned
export const ASSIGNED_STATUSES = [
  "ASSIGNED",
  "IN_PROGRESS",
  "RESTORED",
] as const satisfies OutageStatus[]

export const assignedHref = (status?: OutageStatus, page?: number) =>
  listHref("/dashboard/assigned", status, page)

export const connectionHref = (page?: number) => listHref("/dashboard/connection", undefined, page)

// The Zone Manager's zone's outages
export const zoneOutagesHref = (status?: OutageStatus, page?: number) =>
  listHref("/dashboard/zone-outages", status, page)

// The Zone Manager's zone's outage reports
export const zoneReportsHref = (status?: OutageReportStatus, page?: number) =>
  listHref("/dashboard/zone-reports", status, page)

// The Zone Manager's zone's service requests
export const zoneRequestsHref = (status?: ServiceRequestStatus, page?: number) =>
  listHref("/dashboard/requests", status, page)

// Every job posting, for an admin
export const postingsHref = (status?: JobPostingStatus, page?: number) =>
  listHref("/dashboard/postings", status, page)

// One posting's paid applications, for an admin to review
export const postingApplicationsHref = (
  postingId: string,
  status?: ApplicationStatus,
  page?: number,
) => listHref(`/dashboard/postings/${postingId}`, status, page)

// The Zone Manager's zone's customers, by search text and area
export const zoneCustomersHref = (filters: { search?: string; areaId?: string } = {}, page = 1) =>
  queryHref("/dashboard/customers", filters, page)

// Every active employee, for an admin, by search text, role and zone
export const employeesHref = (
  filters: { search?: string; role?: EmployeeRole; zoneId?: string } = {},
  page = 1,
) => queryHref("/dashboard/employees", filters, page)

/*
Every user, for an admin, by search text, role, banned or not, and order (`sort` is
"<sortBy>-<sortOrder>"; newest first by default)
*/
export const usersHref = (
  filters: { search?: string; role?: UserRole; isBanned?: "true" | "false"; sort?: string } = {},
  page = 1,
) => queryHref("/dashboard/users", filters, page)

// The Zone Manager's zone's load shedding, the week from `from` (this week by default)
export const zoneScheduleHref = (from?: string) =>
  from ? `/dashboard/schedule?from=${from}` : "/dashboard/schedule"

/*
An admin's view of the payments page: every payment, by search text, status and the days the
checkout opened (from and to are Dhaka days like 2026-11-28)
*/
export const allPaymentsHref = (
  filters: { search?: string; status?: PaymentStatus; from?: string; to?: string } = {},
  page = 1,
) => queryHref("/dashboard/payments", filters, page)

// The audit log, by action, record type and days; or one person's actions, or one record's history
export type AuditLogFilters = {
  action?: AuditAction
  entityType?: AuditEntityType
  from?: string
  to?: string
  actorId?: string
  entityId?: string
}

export const auditLogsHref = (filters: AuditLogFilters = {}, page = 1) =>
  queryHref("/dashboard/logs", filters, page)

/*
Outage analytics over a range of Dhaka days: a Zone Manager's own zone, or for an admin one zone
or, with none, the whole company
*/
export type AnalyticsFilters = { zoneId?: string; from?: string; to?: string }

export const analyticsHref = (filters: AnalyticsFilters = {}) =>
  queryHref("/dashboard/analytics", filters)

// Anyone else's view of it: their own payments, by status
export const paymentsHref = (status?: PaymentStatus, page?: number) =>
  listHref("/dashboard/payments", status, page)

// `?status=` as one of `statuses`, undefined (all) for anything else
export const parseStatus = <Status extends string>(
  statuses: readonly Status[],
  value: string | string[] | undefined,
) => statuses.find((status) => status === value)

export const EMPLOYEE_ROLES = ["ADMIN", "ZONE_MANAGER", "TECHNICIAN"] as const

export type EmployeeRole = (typeof EMPLOYEE_ROLES)[number]

// The user object every auth endpoint returns (backend docs/api-docs/auth.md#user-object)
export type User = {
  id: string
  name: string
  email: string
  // A mobile like "01711000001"; null until added (a connection request asks for it)
  phone: string | null
  // The active electricity connection; null until a connection request is completed
  customer: { id: string; areaId: string; address: string; meterNumber: string } | null
  // The active job at the company; null for a non-employee. zoneId is null for an admin
  employee: { id: string; role: EmployeeRole; zoneId: string | null } | null
}

// A user as the admin endpoints return them (backend docs/api-docs/user.md#admin-user-object)
export type AdminUser = User & {
  isBanned: boolean
  createdAt: string
}

// The roles GET /admin/users?role= takes: CUSTOMER has an active connection, the others an active job
export const USER_ROLES = ["CUSTOMER", ...EMPLOYEE_ROLES] as const

export type UserRole = (typeof USER_ROLES)[number]

// The grid (backend docs/api-docs/grid.md): a zone has feeders, a feeder supplies areas
export type Zone = {
  id: string
  name: string
  code: string
}

export type Feeder = {
  id: string
  zoneId: string
  name: string
  code: string
}

// What GET /areas returns: the area with its feeder and zone
export type Area = {
  id: string
  name: string
  feeder: Omit<Feeder, "zoneId"> & { zone: Zone }
}

// A planned power cut on one feeder (backend docs/api-docs/schedule.md). Times are UTC ISO strings
const SLOT_STATUSES = ["TENTATIVE", "CONFIRMED", "CANCELLED"] as const

export type SlotStatus = (typeof SLOT_STATUSES)[number]

export type Slot = {
  id: string
  feederId: string
  startsAt: string
  endsAt: string
  status: SlotStatus
}

// GET /schedules: slots on Dhaka days `from` to `to` (YYYY-MM-DD), each with its feeder
export type Schedule = {
  from: string
  to: string
  slots: (Slot & { feeder: Pick<Feeder, "name" | "code"> })[]
}

export const OUTAGE_REPORT_STATUSES = ["PENDING", "LINKED", "DISMISSED"] as const

export type OutageReportStatus = (typeof OUTAGE_REPORT_STATUSES)[number]

// What a customer sees of their own report
export type OutageReport = {
  id: string
  status: OutageReportStatus
  description: string | null
  dismissReason: string | null
  // Set when LINKED; the status page is /outages/:outageId
  outageId: string | null
  createdAt: string
  updatedAt: string
  area: Pick<Area, "id" | "name">
}

// What a Zone Manager sees: the area's feeder and who reported
export type ZoneOutageReport = Omit<OutageReport, "area"> & {
  area: Pick<Area, "id" | "name"> & { feeder: Pick<Feeder, "id" | "name" | "code"> }
  customer: { meterNumber: string; user: { name: string } }
}

// A connection, as Zone Managers list it (backend docs/api-docs/customer.md)
export type Customer = {
  id: string
  address: string
  meterNumber: string
  createdAt: string
  updatedAt: string
  area: Pick<Area, "id" | "name"> & {
    feeder: Pick<Feeder, "id" | "name" | "code"> & { zone: Pick<Zone, "id" | "name"> }
  }
  user: { id: string; name: string; email: string; phone: string | null }
}

// Backend docs/api-docs/service-request.md
const SERVICE_REQUEST_TYPES = ["CONNECTION", "MOVE", "METER_CHANGE", "DISCONNECTION"] as const

export type ServiceRequestType = (typeof SERVICE_REQUEST_TYPES)[number]

export const SERVICE_REQUEST_STATUSES = [
  "PENDING",
  "APPROVED",
  "COMPLETED",
  "REJECTED",
  "CANCELLED",
] as const

// APPROVED waits for the fee; a disconnection goes straight to COMPLETED on approval
export type ServiceRequestStatus = (typeof SERVICE_REQUEST_STATUSES)[number]

export type ServiceRequest = {
  id: string
  type: ServiceRequestType
  status: ServiceRequestStatus
  // CONNECTION and MOVE
  address: string | null
  // METER_CHANGE and DISCONNECTION
  reason: string | null
  // Set on approval
  meterNumber: string | null
  // Whole taka, set on approval
  fee: number | null
  rejectReason: string | null
  createdAt: string
  updatedAt: string
  // The area it's for: the new one for a connection or move
  area: Pick<Area, "id" | "name"> & {
    feeder: Pick<Feeder, "id" | "name" | "code"> & { zone: Pick<Zone, "id" | "name"> }
  }
  // The connection it changes; null for a connection
  customer: {
    id: string
    address: string
    meterNumber: string
    area: Pick<Area, "id" | "name">
  } | null
}

// What a Zone Manager or an admin sees
export type ReviewServiceRequest = ServiceRequest & {
  user: { id: string; name: string; email: string; phone: string | null }
  reviewedBy: { id: string; name: string } | null
}

// GET /service-fees; DISCONNECTION is free
export type ServiceFee = {
  type: Exclude<ServiceRequestType, "DISCONNECTION">
  amount: number
  updatedAt: string
}

// An unplanned power cut, as the public status page shows it (backend docs/api-docs/outage.md)
export const OUTAGE_STATUSES = ["CONFIRMED", "ASSIGNED", "IN_PROGRESS", "RESTORED"] as const

export type OutageStatus = (typeof OUTAGE_STATUSES)[number]

// Set by the technician; required to restore
export const OUTAGE_CAUSES = [
  "TRANSFORMER_FAULT",
  "CABLE_DAMAGE",
  "EMERGENCY_MAINTENANCE",
  "TEMPORARY_TRIP",
  "OTHER",
] as const

export type OutageCause = (typeof OUTAGE_CAUSES)[number]

export type Outage = {
  id: string
  status: OutageStatus
  cause: OutageCause | null
  note: string | null
  confirmedAt: string
  assignedAt: string | null
  startedAt: string | null
  restoredAt: string | null
  updatedAt: string
  zone: Pick<Zone, "id" | "name">
  areas: (Pick<Area, "id" | "name"> & { feeder: Pick<Feeder, "id" | "name" | "code"> })[]
  reportCount: number
}

// GET /outages/zone: a Zone Manager's outages, each naming its technician (backend docs/api-docs/outage.md)
export type ZoneOutage = Outage & { technician: { id: string; name: string } | null }

export type Tokens = {
  accessToken: string
  refreshToken: string
}

// What logging in, signing up and refreshing return
export type AuthResponse = Tokens & { user: User }

// An active employment, as GET /employees lists it (backend docs/api-docs/employee.md)
export type Employee = {
  id: string
  role: EmployeeRole
  createdAt: string
  endedAt: string | null
  // null for an admin
  zone: Zone | null
  user: { id: string; name: string; email: string }
  // The technician's assigned or in-progress outage
  activeJob: { id: string; status: OutageStatus } | null
}

// A job opening in one zone (backend docs/api-docs/job-posting.md)
export const JOB_POSTING_STATUSES = ["OPEN", "CLOSED"] as const

// CLOSED also once the deadline day has ended in Dhaka
export type JobPostingStatus = (typeof JOB_POSTING_STATUSES)[number]

export type JobPosting = {
  id: string
  // Admins post both kinds
  role: Exclude<EmployeeRole, "ADMIN">
  title: string
  description: string
  vacancies: number
  // Whole taka
  applicationFee: number
  // The last day to apply, e.g. "2026-12-31" (Dhaka)
  deadline: string
  status: JobPostingStatus
  createdAt: string
  updatedAt: string
  zone: Pick<Zone, "id" | "name" | "code">
}

export const APPLICATION_STATUSES = [
  "PAYMENT_PENDING",
  "SUBMITTED",
  "SHORTLISTED",
  "HIRED",
  "REJECTED",
] as const

// PAYMENT_PENDING until the fee is paid, then SUBMITTED for the poster to review; HIRED and REJECTED are final
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number]

/*
Anyone who isn't an employee can apply, logged in or not; the email is the applicant's, confirmed by
a code or taken from their account. `statusToken` makes the status link, /applications/status/:token
*/
export type Application = {
  id: string
  status: ApplicationStatus
  name: string
  email: string
  phone: string
  // The CV, a PDF on Cloudinary
  cvUrl: string
  statusToken: string
  createdAt: string
  updatedAt: string
  jobPosting: Pick<JobPosting, "id" | "title" | "role" | "applicationFee" | "zone">
}

// What a reviewer lists: paid applications only, as one still waiting for its fee isn't theirs yet
// (backend docs/api-docs/application.md)
export const REVIEWABLE_STATUSES = [
  "SUBMITTED",
  "SHORTLISTED",
  "HIRED",
  "REJECTED",
] as const satisfies ApplicationStatus[]

/*
GET /job-postings/:id/applications and PATCH /applications/:id/status. SUBMITTED can be
shortlisted or rejected, SHORTLISTED hired or rejected
*/
export type ReviewApplication = Omit<Application, "jobPosting" | "statusToken"> & {
  // Who made the last review
  reviewedBy: { id: string; name: string } | null
  // The employee row a hire created
  employee: { id: string; role: EmployeeRole; zoneId: string | null } | null
  jobPosting: Pick<JobPosting, "id" | "title" | "role" | "vacancies" | "zone">
}

export const PAYMENT_STATUSES = ["PENDING", "COMPLETED", "FAILED"] as const

// Only Stripe's webhook changes it; FAILED means the checkout expired unpaid
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]

export type Payment = {
  id: string
  // Whole taka
  amount: number
  currency: string
  status: PaymentStatus
  paidAt: string | null
  // Set with COMPLETED, e.g. "GL-20261127-AF1B0647"; GET /payments/:id/invoice downloads it
  invoiceNumber: string | null
  createdAt: string
  updatedAt: string
  // Exactly one of the two is set
  application:
    | (Pick<Application, "id" | "status"> & {
        jobPosting: Pick<JobPosting, "id" | "title" | "role" | "zone">
      })
    | null
  serviceRequest:
    | (Pick<ServiceRequest, "id" | "type" | "status"> & { area: Pick<Area, "id" | "name"> })
    | null
}

// Pay Application Fee or Pay Service Fee: open checkoutUrl to pay on Stripe
export type Checkout = Payment & { checkoutUrl: string }

/*
GET /analytics/outages: outages confirmed in a range of Dhaka days (backend
docs/api-docs/analytics.md). Minutes are whole; averages are null when nothing got that far
*/
export type OutageAnalytics = {
  // null for the whole company (admins only)
  zone: Pick<Zone, "id" | "name" | "code"> | null
  from: string
  to: string
  outages: {
    total: number
    active: number
    restored: number
    avgAssignMinutes: number | null
    avgRestorationMinutes: number | null
  }
  byStatus: Record<OutageStatus, number>
  // Restored outages only
  byCause: Record<OutageCause, number>
  // Reports made in the range, by their status now
  reports: Record<OutageReportStatus, number>
  // Every day in the range, empty ones included
  daily: { date: string; outages: number }[]
  // The 10 areas off longest; an active outage counts until now
  topAreas: {
    id: string
    name: string
    feederCode: string
    zoneCode: string
    outages: number
    minutesOff: number
  }[]
  // Each zone, for the whole company; null for one zone
  byZone:
    | {
        id: string
        name: string
        code: string
        outages: number
        active: number
        avgRestorationMinutes: number | null
      }[]
    | null
}

/*
GET /admin/payments: every payment, with who paid: the applicant's name and email, or the
requester's account (backend docs/api-docs/payment.md)
*/
export type AdminPayment = Omit<Payment, "application" | "serviceRequest"> & {
  application: (NonNullable<Payment["application"]> & Pick<Application, "name" | "email">) | null
  serviceRequest:
    | (NonNullable<Payment["serviceRequest"]> & {
        user: { id: string; name: string; email: string }
      })
    | null
}

// GET /admin/stats: the company as it stands now (backend docs/api-docs/admin.md)
export type AdminStats = {
  users: {
    total: number
    banned: number
    // Users with an active connection
    customers: number
    // Active employees by role
    technicians: number
    zoneManagers: number
    admins: number
  }
  // Not deleted
  grid: { zones: number; feeders: number; areas: number }
  // active: not restored yet
  outages: { active: number; byStatus: Record<OutageStatus, number> }
  reports: Record<OutageReportStatus, number>
  // openPostings: still taking applications
  hiring: { openPostings: number; applications: Record<ApplicationStatus, number> }
  // collected: whole taka from completed payments
  payments: { byStatus: Record<PaymentStatus, number>; collected: number }
}

export const AUDIT_ACTIONS = [
  "USER_BANNED",
  "USER_UNBANNED",
  "ZONE_DELETED",
  "FEEDER_DELETED",
  "AREA_DELETED",
  "SLOT_CANCELLED",
  "SCHEDULE_DAY_CONFIRMED",
  "OUTAGE_CONFIRMED",
  "OUTAGE_ASSIGNED",
  "OUTAGE_STATUS_CHANGED",
  "EMPLOYMENT_ENDED",
  "PAYMENT_COMPLETED",
  "APPLICATION_STATUS_CHANGED",
  "EMPLOYEE_HIRED",
  "SERVICE_REQUEST_APPROVED",
  "SERVICE_REQUEST_REJECTED",
  "SERVICE_REQUEST_COMPLETED",
  "CUSTOMER_DISCONNECTED",
  "CUSTOMER_ADDRESS_CORRECTED",
  "SERVICE_FEE_CHANGED",
  "ZONE_CREATED",
  "ZONE_UPDATED",
  "FEEDER_CREATED",
  "FEEDER_UPDATED",
  "AREA_CREATED",
  "AREA_UPDATED",
  "JOB_POSTING_CREATED",
  "JOB_POSTING_UPDATED",
  "JOB_POSTING_DELETED",
  "OUTAGE_REPORT_DISMISSED",
] as const

export type AuditAction = (typeof AUDIT_ACTIONS)[number]

export const AUDIT_ENTITY_TYPES = [
  "USER",
  "ZONE",
  "FEEDER",
  "AREA",
  "SLOT",
  "OUTAGE",
  "EMPLOYEE",
  "PAYMENT",
  "APPLICATION",
  "CUSTOMER",
  "SERVICE_REQUEST",
  "SERVICE_FEE",
  "JOB_POSTING",
  "OUTAGE_REPORT",
] as const

export type AuditEntityType = (typeof AUDIT_ENTITY_TYPES)[number]

// GET /admin/audit-logs: one critical action, written with the change it records
export type AuditLog = {
  id: string
  action: AuditAction
  entityType: AuditEntityType
  entityId: string
  // The fields that changed; null when there's nothing to show
  before: Record<string, unknown> | null
  after: Record<string, unknown> | null
  createdAt: string
  // null when the system acted, e.g. Stripe's webhook
  actor: { id: string; name: string; email: string } | null
}

import { z } from "zod"

import { EMPLOYEE_ROLES } from "@/lib/types"

export const PAGE_SIZE = 6

// Each sort as the backend's sortBy and sortOrder
export const SORT_OPTIONS = [
  { value: "NEWEST", label: "Newest first", sortBy: "createdAt", sortOrder: "desc" },
  { value: "DEADLINE", label: "Closing soon", sortBy: "deadline", sortOrder: "asc" },
] as const

export const DEFAULT_SORT = "NEWEST"

// Open postings by default; "ALL" drops the backend's status filter
export const STATUS_OPTIONS = [
  { value: "OPEN", label: "Open" },
  { value: "CLOSED", label: "Closed" },
  { value: "ALL", label: "All" },
] as const

export const DEFAULT_STATUS = "OPEN"

// Admins aren't hired through postings
export const POSTING_ROLES = EMPLOYEE_ROLES.filter((role) => role !== "ADMIN")

const sortValues = SORT_OPTIONS.map(({ value }) => value) as [string, ...string[]]
const statusValues = STATUS_OPTIONS.map(({ value }) => value) as [string, ...string[]]

/*
Mirrors the backend's list query rules. Each invalid value is dropped on its own (`catch`), so a
hand-edited URL shows the rest of the filters instead of the backend rejecting the whole list
*/
const filtersSchema = z.object({
  search: z.string().trim().min(1).max(100).optional().catch(undefined),
  zoneId: z.uuid().optional().catch(undefined),
  role: z.enum(POSTING_ROLES).optional().catch(undefined),
  status: z.enum(statusValues).catch(DEFAULT_STATUS),
  sort: z.enum(sortValues).catch(DEFAULT_SORT),
  page: z.coerce.number().int().min(1).catch(1),
})

export type JobFilters = z.output<typeof filtersSchema>

type SearchParams = Record<string, string | string[] | undefined>

// First value of a repeated param, with blank values treated as missing
const firstValue = (value: string | string[] | undefined) => {
  const first = Array.isArray(value) ? value[0] : value

  return first?.trim() ? first : undefined
}

export const parseFilters = (searchParams: SearchParams): JobFilters =>
  filtersSchema.parse(
    Object.fromEntries(
      Object.entries(searchParams).map(([key, value]) => [key, firstValue(value)]),
    ),
  )

const DEFAULTS: Record<string, unknown> = { status: DEFAULT_STATUS, sort: DEFAULT_SORT, page: 1 }

// The page's query string for these filters, leaving out defaults so URLs stay short
export const toQueryString = (filters: JobFilters) => {
  const params = new URLSearchParams()

  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && DEFAULTS[key] !== value) {
      params.set(key, String(value))
    }
  }

  return params.toString()
}

// The backend's query for these filters and a page
export const toBackendQuery = ({ search, zoneId, role, status, sort, page }: JobFilters) => {
  const { sortBy, sortOrder } = SORT_OPTIONS.find(({ value }) => value === sort) ?? SORT_OPTIONS[0]
  const params = new URLSearchParams({ sortBy, sortOrder, page: String(page) })
  params.set("limit", String(PAGE_SIZE))

  for (const [key, value] of Object.entries({ search, zoneId, role })) {
    if (value) {
      params.set(key, value)
    }
  }

  if (status !== "ALL") {
    params.set("status", status)
  }

  return params.toString()
}

export const hasActiveFilters = ({ search, zoneId, role, status }: JobFilters) =>
  [search, zoneId, role].some((value) => value !== undefined) || status !== DEFAULT_STATUS

import "server-only"
import { cacheLife } from "next/cache"

import { apiFetch, type ApiResponse } from "@/lib/api"
import type { Outage, OutageStatus } from "@/lib/types"

/*
One outage for its public status page. The backend caches it and drops that copy on every change,
so this keeps it only for seconds: the page and its metadata share one fetch, and a reload soon
shows the new status. 404 for a missing outage, 400 for a malformed id
*/
export const getOutage = async (id: string) => {
  "use cache"
  cacheLife("seconds")

  return apiFetch<Outage>(`/outages/${encodeURIComponent(id)}`)
}

export const OUTAGES_PAGE_SIZE = 10

// The public outage list's filters, as GET /outages takes them
export type OutageFilters = { status?: OutageStatus; zoneId?: string; page: number }

/*
Outages anyone can see, newest first, by status and zone. Kept for seconds, like one outage: the
backend caches the list and drops it on every change, so a reload soon shows a new status
*/
export const getOutages = async ({ status, zoneId, page }: OutageFilters) => {
  "use cache"
  cacheLife("seconds")

  const query = new URLSearchParams({ page: String(page), limit: String(OUTAGES_PAGE_SIZE) })

  for (const [key, value] of Object.entries({ status, zoneId })) {
    if (value) {
      query.set(key, value)
    }
  }

  return apiFetch<Outage[]>(`/outages?${query}`)
}

// The statuses of an outage the power is still off for
const ACTIVE_OUTAGE_STATUSES = ["CONFIRMED", "ASSIGNED", "IN_PROGRESS"] as const

/*
Every outage not restored yet, newest first: one call per active status at the backend's largest
page (50), far more than are ever open at once. Kept for seconds, like the list
*/
export const getActiveOutages = async (): Promise<ApiResponse<Outage[]>> => {
  "use cache"
  cacheLife("seconds")

  const results = await Promise.all(
    ACTIVE_OUTAGE_STATUSES.map((status) =>
      apiFetch<Outage[]>(`/outages?status=${status}&limit=50`),
    ),
  )
  const outages: Outage[] = []

  for (const result of results) {
    if (!result.success) {
      return result
    }

    outages.push(...result.data)
  }

  return {
    success: true,
    statusCode: 200,
    message: "Active outages retrieved",
    data: outages.toSorted((a, b) => b.confirmedAt.localeCompare(a.confirmedAt)),
  }
}

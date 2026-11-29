import "server-only"
import { cacheLife, cacheTag } from "next/cache"

import { apiFetch } from "@/lib/api"
import type { Area, Zone } from "@/lib/types"

// The cached grid's tag: the admin grid actions expire it, so a change shows at once
export const GRID_TAG = "grid"

/*
Every area, for a customer picking theirs: the grid has a few dozen at most, so one page of the
backend's largest size holds them all. Public and rarely changed, so it's kept for minutes
*/
export const getAreas = async () => {
  "use cache"
  cacheLife("minutes")
  cacheTag(GRID_TAG)

  return apiFetch<Area[]>("/areas?limit=100")
}

// Every zone, by name, for pickers; kept for minutes like the areas
export const getZones = async () => {
  "use cache"
  cacheLife("minutes")
  cacheTag(GRID_TAG)

  return apiFetch<Zone[]>("/zones")
}

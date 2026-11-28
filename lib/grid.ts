import "server-only"
import { cacheLife } from "next/cache"

import { apiFetch } from "@/lib/api"
import type { Area } from "@/lib/types"

/*
Every area, for a customer picking theirs: the grid has a few dozen at most, so one page of the
backend's largest size holds them all. Public and rarely changed, so it's kept for minutes
*/
export const getAreas = async () => {
  "use cache"
  cacheLife("minutes")

  return apiFetch<Area[]>("/areas?limit=100")
}

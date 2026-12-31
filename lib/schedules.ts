import "server-only"
import { cacheLife } from "next/cache"

import { apiFetch } from "@/lib/api"
import type { Area, Schedule } from "@/lib/types"

/*
One zone's slots on one Dhaka day, for a page showing every zone. Kept for seconds, like the
outage lists: the backend caches schedules and drops them on every change
*/
export const getZoneDay = async (zoneId: string, day: string) => {
  "use cache"
  cacheLife("seconds")

  return apiFetch<Schedule>(`/schedules?zoneId=${zoneId}&from=${day}&to=${day}`)
}

export type ZoneFeeders = { id: string; name: string; feeders: Area["feeder"][] }

// Each zone with its feeders, by name, from the areas (every feeder that supplies one)
export const zonesOf = (areas: Area[]): ZoneFeeders[] => {
  const zones = new Map<string, ZoneFeeders>()

  for (const { feeder } of areas) {
    const zone = zones.get(feeder.zone.id) ?? { ...feeder.zone, feeders: [] }

    if (!zone.feeders.some(({ id }) => id === feeder.id)) {
      zone.feeders.push(feeder)
    }

    zones.set(zone.id, zone)
  }

  return [...zones.values()]
    .map((zone) => ({
      ...zone,
      feeders: zone.feeders.toSorted((a, b) => a.name.localeCompare(b.name)),
    }))
    .toSorted((a, b) => a.name.localeCompare(b.name))
}

"use client"

import { useEffect } from "react"

import { SCHEDULE_AREA_COOKIE } from "../_lib/area-cookie"

const YEAR_SECONDS = 365 * 24 * 60 * 60

/*
Remembers the area picked on the page in a cookie, which the server reads on the next visit, so
the page opens on it before the customer's own area. A cookie the browser refuses is just not
remembered; the URL still has the area
*/
export function RememberArea({ areaId }: { areaId: string }) {
  useEffect(() => {
    document.cookie = `${SCHEDULE_AREA_COOKIE}=${areaId}; path=/schedules; max-age=${YEAR_SECONDS}; samesite=lax`
  }, [areaId])

  return null
}

"use client"

import { useEffect } from "react"

import {
  CONNECTION_COOKIE,
  CONNECTION_COOKIE_SECONDS,
  formatConnectionHint,
  type ConnectionHint,
} from "@/lib/connection-hint"

// Keeps the connection cookie current from a page that has just read the connection
export function RememberConnection({ hint }: { hint: ConnectionHint }) {
  const value = formatConnectionHint(hint)

  useEffect(() => {
    document.cookie = `${CONNECTION_COOKIE}=${value}; path=/; max-age=${CONNECTION_COOKIE_SECONDS}; samesite=lax`
  }, [value])

  return null
}

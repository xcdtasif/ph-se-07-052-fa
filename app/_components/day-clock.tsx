"use client"

import { useEffect, useState, type CSSProperties, type ReactNode } from "react"

import { dhakaInstant, dhakaTimeOf } from "@/lib/dhaka"
import { cn } from "@/lib/utils"

const DAY_MS = 24 * 60 * 60 * 1000
const TICK_MS = 30 * 1000

/*
Keeps the current time on a Dhaka day's tracks: a "Now" label over them, and how far into the day it
is as `--now`, which the tracks draw their line at. Starts from the server's time, then moves while
the page stays open, stopping at the end of the day
*/
export function DayClock({
  day,
  startedAt,
  labelClassName,
  children,
}: {
  day: string
  startedAt: number
  // Puts the label's row over the tracks, past any names beside them
  labelClassName?: string
  children: ReactNode
}) {
  const [now, setNow] = useState(startedAt)

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK_MS)

    return () => clearInterval(timer)
  }, [])

  const passed = (now - dhakaInstant(day, "00:00").getTime()) / DAY_MS
  const style: CSSProperties & Record<"--now", string> = {
    "--now": `${Math.min(1, Math.max(0, passed)) * 100}%`,
  }

  return (
    <div className="flex flex-col gap-2" style={style}>
      <div className={cn("relative h-4 text-xs font-medium tabular-nums", labelClassName)}>
        <span className="absolute left-[clamp(2.25rem,var(--now),100%-2.25rem)] -translate-x-1/2 whitespace-nowrap">
          Now {dhakaTimeOf(new Date(now))}
        </span>
      </div>
      {children}
    </div>
  )
}

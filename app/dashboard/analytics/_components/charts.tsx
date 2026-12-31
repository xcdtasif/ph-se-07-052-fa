"use client"

import type { ReactNode } from "react"
import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from "recharts"

import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { formatDate } from "@/lib/format"
import { cn } from "@/lib/utils"

/*
shadcn's charts (Recharts), one series each, so one hue: the theme's mid grey, which reads on the
light and the dark card alike. Values and labels stay in the text inks; each bar names its value
on hover, and the bar lists write it at the bar's end too
*/
const BAR_COLOR = "var(--chart-2)"

// min-w-0, so a card in a grid shrinks to the phone's width rather than its widest label
export function ChartCard({
  title,
  note,
  children,
  className,
}: {
  title: string
  note?: string
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cn("bg-card flex min-w-0 flex-col gap-4 rounded-xl border p-4", className)}>
      <header className="flex flex-col gap-0.5">
        <h2 className="font-semibold tracking-tight">{title}</h2>
        {note && <p className="text-muted-foreground text-xs">{note}</p>}
      </header>
      {children}
    </section>
  )
}

type BarRow = {
  key: string
  label: string
  value: number
  // The value as written, like "2 h 5 min"; the number itself without one
  display?: string
}

// The labels' column, wide enough for "Emergency maintenance" on one line
const LABEL_WIDTH = 160

// Each row's height; with a fixed bar thickness, a list of 3 and one of 10 look alike
const ROW_HEIGHT = 32

/*
One horizontal bar per row, labels on the left and values at the bars' ends, all on one scale.
Every row shows, zeros included, so a missing cause reads as none rather than unknown
*/
export function BarList({ rows, name }: { rows: BarRow[]; name: string }) {
  const config = { value: { label: name, color: BAR_COLOR } } satisfies ChartConfig
  const data = rows.map((row) => ({ ...row, display: row.display ?? String(row.value) }))

  return (
    <ChartContainer
      config={config}
      className="aspect-auto w-full"
      style={{ height: rows.length * ROW_HEIGHT }}
    >
      <BarChart data={data} layout="vertical" margin={{ left: 0, right: 96, top: 0, bottom: 0 }}>
        <XAxis type="number" dataKey="value" hide />
        {/* Labels start at the card's edge, like a list's, on one line each */}
        <YAxis
          type="category"
          dataKey="label"
          width={LABEL_WIDTH}
          tickLine={false}
          axisLine={false}
          interval={0}
          tick={({ y, payload }: { y?: string | number; payload?: { value?: string } }) => (
            <text x={0} y={Number(y)} dy={4} fontSize={13} fill="var(--foreground)">
              {payload?.value}
            </text>
          )}
        />
        <Bar dataKey="value" fill="var(--color-value)" barSize={10} radius={4} minPointSize={2}>
          <LabelList
            dataKey="display"
            position="right"
            offset={8}
            className="fill-foreground tabular-nums"
            fontSize={13}
          />
        </Bar>
      </BarChart>
    </ChartContainer>
  )
}

// "28 Nov", for the axis
const shortDay = (date: string) => formatDate(date).replace(/ \d{4}$/, "")

const outagesConfig = { outages: { label: "Outages", color: BAR_COLOR } } satisfies ChartConfig

// Outages confirmed each day, a column per day, empty days included
export function DailyChart({
  days,
  empty = "No outages were confirmed on these days.",
}: {
  days: { date: string; outages: number }[]
  // Said in the chart's place, at its height, when no day has any
  empty?: string
}) {
  if (days.every(({ outages }) => outages === 0)) {
    return (
      <p className="text-muted-foreground flex h-56 items-center justify-center text-center text-sm">
        {empty}
      </p>
    )
  }

  return (
    <ChartContainer config={outagesConfig} className="aspect-auto h-56 w-full">
      <BarChart data={days} margin={{ left: -20, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="date"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          minTickGap={24}
          tickFormatter={shortDay}
        />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={48} />
        <Bar dataKey="outages" fill="var(--color-outages)" maxBarSize={24} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartContainer>
  )
}

// A list's bars while they load, at its height, each a little shorter than the one above
export function BarListSkeleton({ rows }: { rows: number }) {
  return (
    <div>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center" style={{ height: ROW_HEIGHT }}>
          <div className="shrink-0" style={{ width: LABEL_WIDTH }}>
            <div className="skeleton h-3 w-24 rounded-sm" />
          </div>
          <div
            className="skeleton h-2.5 rounded-sm"
            style={{ width: `${Math.max(10, 50 - index * 8)}%` }}
          />
        </div>
      ))}
    </div>
  )
}

const COLUMN_HEIGHTS = [35, 60, 45, 80, 30, 55, 70, 40, 90, 50, 65, 35]

export function DailyChartSkeleton() {
  return (
    <div className="flex h-56 items-end gap-2 pb-8 sm:gap-4">
      {COLUMN_HEIGHTS.map((height, index) => (
        <div
          key={index}
          className="skeleton flex-1 rounded-t-sm"
          style={{ height: `${height}%` }}
        />
      ))}
    </div>
  )
}

"use client"

import { RouteError } from "@/components/shared/route-error"

// A dashboard page that throws; the way back is the dashboard's home, which shows the role's work
export default function DashboardError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <RouteError
      error={error}
      retry={retry}
      message="This dashboard page couldn't load. Try again, or go back to your dashboard."
      back={{ href: "/dashboard", label: "Back to dashboard" }}
      heading="h2"
    />
  )
}

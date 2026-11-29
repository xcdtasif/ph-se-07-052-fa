"use client"

import { RouteError } from "@/components/shared/route-error"

// The last boundary inside the root layout, so the navbar and footer stay
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <RouteError
      error={error}
      retry={retry}
      message="An unexpected error stopped this page from loading. Please try again."
      back={{ href: "/", label: "Go home" }}
    />
  )
}

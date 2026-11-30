"use client"

import { ArrowLeftRight } from "lucide-react"
import { useFormStatus } from "react-dom"

import { Button } from "@/components/ui/button"
import type { DashboardView } from "@/lib/dashboard"
import { cn } from "@/lib/utils"

import { openDashboardAction } from "../_actions/view-actions"

const LABELS: Record<DashboardView, string> = { work: "Work", personal: "Personal" }

function SwitchButton({ view, next }: { view: DashboardView; next: DashboardView }) {
  const { pending } = useFormStatus()
  // The side on show is in full colour, the other one dimmed
  const side = (name: DashboardView) => (
    <span className={cn(name !== view && "text-muted-foreground")}>{LABELS[name]}</span>
  )

  return (
    <Button
      type="submit"
      variant="outline"
      size="sm"
      disabled={pending}
      aria-label={`Switch to ${LABELS[next].toLowerCase()}`}
      className="text-sm"
    >
      {side("work")}
      <ArrowLeftRight className="size-4" aria-hidden="true" />
      {side("personal")}
    </Button>
  )
}

// An employee's switch between their work pages and their personal ones, at the tabs' end
export function ViewSwitch({ view }: { view: DashboardView }) {
  const next = view === "work" ? "personal" : "work"

  return (
    <form action={openDashboardAction.bind(null, next)}>
      <SwitchButton view={view} next={next} />
    </form>
  )
}

import type { ReactNode } from "react"

import { LoadingArea } from "@/components/shared/loading-area"
import { SkeletonButton } from "@/components/shared/skeleton-button"
import { SkeletonText } from "@/components/shared/skeleton-text"
import { buttonVariants } from "@/components/ui/button"
import type { EmployeeRole } from "@/lib/types"

import { OutageChartSkeleton } from "./outage-chart"
import { TodaySkeleton } from "./today-timeline"

export const primaryButton = buttonVariants({ size: "lg" })
export const outlineButton = buttonVariants({ variant: "outline", size: "lg" })

// The home page's opening: an optional small line above the title, a sentence, and its buttons
export function HeroFrame({
  eyebrow,
  title,
  text,
  children,
}: {
  eyebrow?: string
  title: string
  text: ReactNode
  children: ReactNode
}) {
  return (
    <section className="flex flex-col items-center gap-4 py-12 text-center sm:pt-20 sm:pb-10">
      {eyebrow && (
        <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
          {eyebrow}
        </p>
      )}
      <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">{title}</h1>
      <p className="text-muted-foreground max-w-xl text-lg text-pretty">{text}</p>
      <div className="flex flex-wrap justify-center gap-3">{children}</div>
    </section>
  )
}

// How many lines each viewer's title and sentence take on a phone. From sm the title is one line, and
// the sentence two, or one for a customer
const PHONE_LINES: Record<EmployeeRole | "CUSTOMER" | "VISITOR", { title: number; text: number }> =
  {
    VISITOR: { title: 2, text: 3 },
    CUSTOMER: { title: 2, text: 1 },
    TECHNICIAN: { title: 2, text: 2 },
    ZONE_MANAGER: { title: 1, text: 2 },
    ADMIN: { title: 2, text: 3 },
  }

// The hero while it loads: everyone but a visitor has the small line above the title. Under it, an
// employee has their outages chart, anyone else today's load shedding
export function HeroSkeleton({ viewer = "VISITOR" }: { viewer?: keyof typeof PHONE_LINES }) {
  const { title, text } = PHONE_LINES[viewer]

  return (
    <div>
      <LoadingArea className="flex flex-col items-center gap-4 py-12 sm:pt-20 sm:pb-10">
        {viewer !== "VISITOR" && <SkeletonText className="w-20 text-xs" />}
        <div className="flex w-full flex-col items-center text-4xl sm:text-5xl">
          <SkeletonText className="w-4/5 max-w-2xl" />
          {title > 1 && <SkeletonText className="w-3/5 sm:hidden" />}
        </div>
        <div className="flex w-full max-w-xl flex-col items-center text-lg">
          {text > 1 && <SkeletonText className="w-full" />}
          {text > 2 && <SkeletonText className="w-11/12 sm:hidden" />}
          <SkeletonText className="w-2/3" />
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <SkeletonButton label="Check your area" size="lg" />
          <SkeletonButton label="Get connected" size="lg" />
        </div>
      </LoadingArea>
      {viewer === "VISITOR" || viewer === "CUSTOMER" ? (
        <TodaySkeleton area={viewer === "CUSTOMER"} />
      ) : (
        <OutageChartSkeleton role={viewer} />
      )}
    </div>
  )
}

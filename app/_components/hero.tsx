import type { ReactNode } from "react"

import { LoadingArea } from "@/components/shared/loading-area"
import { SkeletonButton } from "@/components/shared/skeleton-button"
import { SkeletonText } from "@/components/shared/skeleton-text"
import { buttonVariants } from "@/components/ui/button"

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
    <section className="flex flex-col items-center gap-4 py-12 text-center sm:py-20">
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

// Whoever is looking, the hero is a title, a sentence and two buttons; on a phone the title takes two
// lines and the sentence three
export function HeroSkeleton() {
  return (
    <LoadingArea className="flex flex-col items-center gap-4 py-12 sm:py-20">
      <div className="flex w-full flex-col items-center text-4xl sm:text-5xl">
        <SkeletonText className="w-4/5 max-w-2xl" />
        <SkeletonText className="w-3/5 sm:hidden" />
      </div>
      <div className="flex w-full max-w-xl flex-col items-center text-lg">
        <SkeletonText className="w-full" />
        <SkeletonText className="w-11/12 sm:hidden" />
        <SkeletonText className="w-2/3" />
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <SkeletonButton label="Check your area" size="lg" />
        <SkeletonButton label="Get connected" size="lg" />
      </div>
    </LoadingArea>
  )
}

import type { ReactNode } from "react"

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

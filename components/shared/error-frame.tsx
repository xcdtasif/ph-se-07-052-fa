import type { ReactNode } from "react"

// The frame's buttons, as RetryButton and the empty states' actions look
export const ERROR_ACTION_PROPS = { variant: "outline", size: "sm", className: "text-sm" } as const

/*
A failure's message, styled like the empty states: a dashed frame and muted text, the title too.
`heading` is h1 where nothing else on the page is, as when a whole page failed
*/
export function ErrorFrame({
  title,
  heading: Heading = "h2",
  children,
}: {
  title: string
  heading?: "h1" | "h2"
  children: ReactNode
}) {
  return (
    <div role="alert" className="empty-state flex flex-col items-center gap-4">
      <Heading className="text-lg font-semibold tracking-tight">{title}</Heading>
      {children}
    </div>
  )
}

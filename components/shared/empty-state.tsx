import type { LucideIcon } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"

import { buttonVariants } from "@/components/ui/button"

type EmptyContent = {
  message: ReactNode
  // A way on: the first page, clearing filters, or where to start
  action?: { href: string; label: string }
}

const actionClass = buttonVariants({ variant: "outline", size: "sm", className: "text-sm" })

// Where a list or section has nothing to show: an icon for what's missing, why, and a way on
export function EmptyState({ icon: Icon, message, action }: EmptyContent & { icon: LucideIcon }) {
  return (
    <div className="empty-state flex flex-col items-center gap-3">
      <Icon className="text-muted-foreground/70 size-8" strokeWidth={1.5} aria-hidden="true" />
      <p>{message}</p>
      {action && (
        <Link href={action.href} className={`${actionClass} mt-1`}>
          {action.label}
        </Link>
      )}
    </div>
  )
}

/*
A paged list with no rows: past its last page when it has some (`total`), back to page 1 with the
same filters; otherwise nothing matching its filters (`filtered`, when any are set), or nothing
at all yet (`empty`). `noun` is what it lists, in the plural
*/
export function ListEmptyState({
  icon,
  noun,
  total,
  firstPageHref,
  filtered,
  empty,
}: {
  icon: LucideIcon
  noun: string
  total: number
  firstPageHref: string
  filtered?: EmptyContent | false
  empty: EmptyContent
}) {
  const content: EmptyContent =
    total > 0
      ? {
          message: `There are no ${noun} on this page.`,
          action: { href: firstPageHref, label: "Go to the first page" },
        }
      : filtered || empty

  return <EmptyState icon={icon} {...content} />
}

// The usual `filtered` content for a list with a filter form: say so and offer to clear them
export const noMatches = (noun: string, clearHref: string): EmptyContent => ({
  message: `No ${noun} match your filters.`,
  action: { href: clearHref, label: "Clear filters" },
})

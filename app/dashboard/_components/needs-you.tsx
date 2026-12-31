import { ChevronRight } from "lucide-react"
import Link from "next/link"

import { SkeletonText } from "@/components/shared/skeleton-text"

// One thing waiting for the user: a sentence, and the list or page where they act on it
export type Need = { text: string; href: string }

// "1 outage report" / "3 outage reports"
export const count = (n: number, noun: string, plural = `${noun}s`) =>
  `${n} ${n === 1 ? noun : plural}`

/*
The top of the overview: what's waiting for the user, a line each, each opening where they act
on it; or one line saying nothing is. Keep each sentence to about 36 characters, so every line
fits on one row on a 360px phone
*/
export function NeedsYou({ needs }: { needs: Need[] }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold tracking-tight">Needs you</h2>
      <div className="bg-card overflow-hidden rounded-xl border">
        {needs.length > 0 ? (
          <ul>
            {needs.map(({ text, href }) => (
              <li key={href} className="border-b last:border-b-0">
                <Link
                  href={href}
                  className="focus-visible:ring-ring/50 hover:bg-muted/60 flex items-center justify-between gap-4 px-4 py-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-inset"
                >
                  {text}
                  <ChevronRight
                    className="text-muted-foreground size-4 shrink-0"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground px-4 py-3 text-sm">Nothing needs you right now</p>
        )}
      </div>
    </section>
  )
}

// How many lines there'll be isn't known, so it holds the place of one, the fewest there can be
export function NeedsYouSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold tracking-tight">Needs you</h2>
      <div className="bg-card rounded-xl border px-4 py-3">
        <SkeletonText className="w-56 text-sm" />
      </div>
    </div>
  )
}

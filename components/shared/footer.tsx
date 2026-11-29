import Link from "next/link"

import { HomeLink } from "./home-link"

// The pages about GridLine; Schedules, Outages and Jobs are in the navbar
const LINKS = [
  { href: "/about", label: "About" },
  { href: "/services", label: "Services & fees" },
  { href: "/faq", label: "FAQ" },
]

/*
The dashed line spans the content column, so it lines up with the page's cards. GridLine on the
left and the links on the right from md; on a phone the links sit under it
*/
export function Footer() {
  return (
    <footer className="mx-auto w-full max-w-6xl px-4">
      <div className="divider-dashed text-muted-foreground flex flex-col items-center gap-3 py-6 text-sm md:flex-row md:justify-between">
        <HomeLink className="text-foreground text-lg font-semibold" />
        <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-6 gap-y-2">
          {LINKS.map(({ href, label }) => (
            <Link key={href} href={href} className="hover:text-foreground">
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  )
}

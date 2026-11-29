import { HardHat, Home, MapPinned, ShieldCheck } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"

import { PageHeader } from "@/components/shared/page-header"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { READING_COLUMN } from "@/lib/layout"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "About",
  description:
    "GridLine runs the power lines in its zones: connections, load shedding, outage repairs and the crews who fix them, all online.",
}

const GRID_LEVELS = [
  { name: "Zone", example: "Mirpur", text: "Run by one Zone Manager, with its own technicians." },
  {
    name: "Feeder",
    example: "Pallabi (MIR-F02)",
    text: "A line from the substation; load shedding and outages happen per feeder.",
  },
  {
    name: "Area",
    example: "Mirpur 10, Block C",
    text: "Where customers live; each is supplied by one feeder.",
  },
]

const ROLES = [
  {
    icon: Home,
    title: "Customers",
    text: "Request a connection, a move, a meter change or a disconnection, pay the fee once it's approved, and report when their area loses power.",
  },
  {
    icon: HardHat,
    title: "Technicians",
    text: "Take one outage at a time in their zone, mark it in progress, and restore the power with its cause.",
  },
  {
    icon: MapPinned,
    title: "Zone Managers",
    text: "Run one zone: approve requests, plan load shedding on its feeders, confirm outage reports and send a technician.",
  },
  {
    icon: ShieldCheck,
    title: "Admins",
    text: "Run the company: the grid, the service fees, hiring, user accounts, payments and the audit log.",
  },
]

// Public: what GridLine is, how its grid is laid out, and who does what on it
export default function AboutPage() {
  return (
    <section className={cn(READING_COLUMN, "flex flex-col gap-10")}>
      <div className="flex flex-col gap-2">
        <PageHeader title="About GridLine" />
        <p className="text-muted-foreground text-pretty">
          GridLine distributes electricity across its zones. Instead of queues at an office and
          calls that go unanswered, everything happens here: getting connected, knowing when your
          area loses power, and watching an outage until a technician has fixed it.
        </p>
      </div>

      <section aria-labelledby="grid-heading" className="flex flex-col gap-4">
        <h2 id="grid-heading" className="text-xl font-semibold tracking-tight">
          How the grid is laid out
        </h2>
        <ol className="grid gap-4 sm:grid-cols-3">
          {GRID_LEVELS.map(({ name, example, text }) => (
            <li key={name} className="contents">
              <Card>
                <CardHeader>
                  <CardTitle>
                    <h3>{name}</h3>
                  </CardTitle>
                  <p className="text-muted-foreground text-xs">e.g. {example}</p>
                </CardHeader>
                <CardContent>
                  <p className="text-pretty">{text}</p>
                </CardContent>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="roles-heading" className="flex flex-col gap-4">
        <h2 id="roles-heading" className="text-xl font-semibold tracking-tight">
          Who does what
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {ROLES.map(({ icon: Icon, title, text }) => (
            <li key={title} className="contents">
              <Card>
                <CardHeader className="flex items-center gap-2">
                  <Icon className="text-muted-foreground size-4" aria-hidden="true" />
                  <CardTitle>
                    <h3>{title}</h3>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground text-pretty">{text}</p>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link href="/services" className={buttonVariants()}>
          Services & fees
        </Link>
        <Link href="/jobs" className={buttonVariants({ variant: "outline" })}>
          Join the crews
        </Link>
      </div>
    </section>
  )
}

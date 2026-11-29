import { Briefcase, Zap } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

import { ApiError } from "@/components/shared/api-error"
import { PageHeader } from "@/components/shared/page-header"
import { SkeletonText } from "@/components/shared/skeleton-text"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { reportsHref } from "@/lib/dashboard"
import { formatBdt } from "@/lib/format"
import { READING_COLUMN } from "@/lib/layout"
import { getServiceFees } from "@/lib/service-fees"
import { CONNECTION_HREF, SERVICE_REQUEST_LABELS } from "@/lib/service-requests"
import type { ServiceRequestType } from "@/lib/types"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Services & fees",
  description:
    "What a new connection, a move and a meter change cost at GridLine, charged only once your Zone Manager approves the request.",
}

// In the order a customer meets them; disconnection has no fee row, it's free
const SERVICES: { type: ServiceRequestType; description: string }[] = [
  {
    type: "CONNECTION",
    description: "A meter installed at your address, for anyone with an account.",
  },
  {
    type: "MOVE",
    description: "Your connection moved to a new address, in any area, with the meter there.",
  },
  {
    type: "METER_CHANGE",
    description: "A new meter in place of your current one, at the same address.",
  },
  {
    type: "DISCONNECTION",
    description: "Your connection ended once your Zone Manager approves it.",
  },
]

const STEPS = [
  "Send the request from your Connection page, with the area, address and phone number.",
  "Your area's Zone Manager approves it with the meter number, or rejects it with a reason.",
  "Pay the fee on Stripe and the change is made at once. Nothing is charged before approval.",
]

function ServiceGrid({ fee }: { fee: (type: ServiceRequestType) => string | null }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {SERVICES.map(({ type, description }) => (
        <li key={type} className="contents">
          <Card>
            <CardHeader>
              <CardTitle>
                <h3>{SERVICE_REQUEST_LABELS[type]}</h3>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <p className="text-2xl font-semibold tabular-nums">
                {fee(type) ?? <SkeletonText className="w-24" />}
              </p>
              <p className="text-muted-foreground">{description}</p>
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  )
}

// Disconnection is free whatever the fee list says, so it never waits for it
const FREE = (type: ServiceRequestType) => (type === "DISCONNECTION" ? "Free" : null)

// The admins' current fees, the same ones checkout charges
async function Fees() {
  const result = await getServiceFees()

  if (!result.success) {
    return <ApiError error={result} />
  }

  return (
    <ServiceGrid
      fee={(type) => {
        const amount = result.data.find((fee) => fee.type === type)?.amount

        return FREE(type) ?? (amount === undefined ? "N/A" : formatBdt(amount))
      }}
    />
  )
}

const OTHER_SERVICES = [
  {
    icon: Zap,
    title: "Outage reports",
    description:
      "Customers report that their area has no power, free. Each outage gets a public status page that follows it until the power is back.",
    link: { href: reportsHref(), label: "Report an outage" },
  },
  {
    icon: Briefcase,
    title: "Jobs",
    description:
      "Technician and Zone Manager positions in each zone. Each posting shows its application fee, paid when you apply.",
    link: { href: "/jobs", label: "Browse jobs" },
  },
]

/*
Public: the paid connection services with the admins' live fees (cached for minutes and expired
when an admin changes one), how a request gets approved and paid, and the free services
*/
export default function ServicesPage() {
  return (
    <section className={cn(READING_COLUMN, "flex flex-col gap-10")}>
      <div className="flex flex-col gap-2">
        <PageHeader title="Services & fees" />
        <p className="text-muted-foreground text-pretty">
          Everything about your electricity connection is requested online. Fees are set by GridLine
          and paid once, on Stripe, after your request is approved.
        </p>
      </div>

      <section aria-labelledby="connection-heading" className="flex flex-col gap-4">
        <h2 id="connection-heading" className="text-xl font-semibold tracking-tight">
          Your connection
        </h2>
        <Suspense fallback={<ServiceGrid fee={FREE} />}>
          <Fees />
        </Suspense>
      </section>

      <section aria-labelledby="steps-heading" className="flex flex-col gap-4">
        <h2 id="steps-heading" className="text-xl font-semibold tracking-tight">
          How a request works
        </h2>
        <ol className="flex flex-col gap-3">
          {STEPS.map((step, index) => (
            <li key={step} className="flex items-center gap-3">
              <span
                className="bg-primary text-primary-foreground flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
                aria-hidden="true"
              >
                {index + 1}
              </span>
              <span className="text-pretty">{step}</span>
            </li>
          ))}
        </ol>
        <p className="text-muted-foreground text-sm">
          One request at a time, and you can cancel it until it&apos;s paid.
        </p>
        <Link href={CONNECTION_HREF} className={buttonVariants({ className: "w-fit" })}>
          Request a connection
        </Link>
      </section>

      <section aria-labelledby="other-heading" className="flex flex-col gap-4">
        <h2 id="other-heading" className="text-xl font-semibold tracking-tight">
          Also on GridLine
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {OTHER_SERVICES.map(({ icon: Icon, title, description, link }) => (
            <li key={title} className="contents">
              <Card>
                <CardHeader className="flex items-center gap-2">
                  <Icon className="text-muted-foreground size-4" aria-hidden="true" />
                  <CardTitle>
                    <h3>{title}</h3>
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col items-start gap-4">
                  <p className="text-muted-foreground flex-1">{description}</p>
                  <Link
                    href={link.href}
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    {link.label}
                  </Link>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      </section>
    </section>
  )
}

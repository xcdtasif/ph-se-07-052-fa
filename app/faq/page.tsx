import { ChevronDown } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import type { ReactNode } from "react"

import { PageHeader } from "@/components/shared/page-header"
import { applicationsHref, paymentsHref, reportsHref } from "@/lib/dashboard"
import { READING_COLUMN } from "@/lib/layout"
import { CONNECTION_HREF } from "@/lib/service-requests"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Answers about getting connected, fees and payments, reporting a power outage, and applying for a job at GridLine.",
}

const link = (href: string, label: string) => (
  <Link href={href} className="text-foreground underline underline-offset-4">
    {label}
  </Link>
)

const GROUPS: { title: string; questions: { q: string; a: ReactNode }[] }[] = [
  {
    title: "Connections and fees",
    questions: [
      {
        q: "How do I get connected?",
        a: (
          <>
            Sign up, then send a request from your {link(CONNECTION_HREF, "Connection")} page with
            your area, address and phone number. Your area&apos;s Zone Manager approves it with the
            meter being installed, you pay the fee, and the connection is yours at once.
          </>
        ),
      },
      {
        q: "When do I pay, and how much?",
        a: (
          <>
            Only after your request is approved, so nothing is ever charged for a request
            that&apos;s rejected. The fees are on {link("/services", "Services & fees")};
            disconnection is free.
          </>
        ),
      },
      {
        q: "Can I cancel a request?",
        a: "Yes, from your Connection page, any time until it's paid. You can have one request open at a time.",
      },
      {
        q: "How do I move house or change my meter?",
        a: "Once you're connected, your Connection page has Move, Change meter and Disconnect. Each goes to the Zone Manager of the area it's for.",
      },
    ],
  },
  {
    title: "Outages",
    questions: [
      {
        q: "How do I report a power outage?",
        a: (
          <>
            Customers report from {link(reportsHref(), "Outage reports")}, for the area of their own
            connection. If an outage is already confirmed there, your report joins it.
          </>
        ),
      },
      {
        q: "What happens after I report?",
        a: "Your Zone Manager confirms the outage, or dismisses the report with a reason, and sends a technician. Its status page follows it from Confirmed to Assigned, In progress and Restored, with the cause once it's fixed.",
      },
      {
        q: "Can my neighbours follow it too?",
        a: "Yes. An outage's status page is public, so anyone with the link can see it without logging in.",
      },
      {
        q: "What's the difference between load shedding and an outage?",
        a: (
          <>
            Load shedding is planned: Zone Managers schedule it on each feeder ahead of time, and
            your area&apos;s week is on {link("/schedules", "Schedules")}. An outage is a fault
            nobody planned, like a transformer fault or a damaged cable.
          </>
        ),
      },
    ],
  },
  {
    title: "Jobs",
    questions: [
      {
        q: "Who can apply?",
        a: "Anyone who doesn't already work at GridLine. Without an account, you confirm your email with a code first.",
      },
      {
        q: "Is there an application fee?",
        a: "Yes, shown on each posting. Your application is sent once it's paid, and the invoice is emailed to you.",
      },
      {
        q: "How do I follow my application?",
        a: (
          <>
            Through the status link we email you. With an account, it&apos;s also under{" "}
            {link(applicationsHref(), "Applications")}. You&apos;re emailed at each change.
          </>
        ),
      },
      {
        q: "What happens if I'm hired?",
        a: "The account with your email becomes an employee account. If you don't have one, it's made for you: log in with Google or set a password.",
      },
    ],
  },
  {
    title: "Payments",
    questions: [
      {
        q: "How do I pay?",
        a: "By card on Stripe Checkout, in taka. GridLine never sees your card details.",
      },
      {
        q: "Where are my receipts?",
        a: (
          <>
            Every payment is listed under {link(paymentsHref(), "Payments")}, with a PDF invoice for
            each one that&apos;s paid.
          </>
        ),
      },
    ],
  },
]

/*
Public: answers grouped by topic, each a native disclosure, so they open without JavaScript and
work with a keyboard and screen readers. They share a name, so opening one closes the one open
*/
export default function FaqPage() {
  return (
    <section className={cn(READING_COLUMN, "flex flex-col gap-10")}>
      <div className="flex flex-col gap-2">
        <PageHeader title="Frequently asked questions" />
        <p className="text-muted-foreground text-pretty">
          Getting connected, paying, reporting an outage and applying for a job.
        </p>
      </div>
      {GROUPS.map(({ title, questions }) => (
        <section key={title} aria-label={title} className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
          <div className="bg-card divide-y overflow-hidden rounded-xl border">
            {questions.map(({ q, a }) => (
              <details key={q} name="faq" className="group">
                <summary className="hover:bg-muted/50 flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-3 font-medium [&::-webkit-details-marker]:hidden">
                  {q}
                  <ChevronDown
                    className="text-muted-foreground size-4 shrink-0 transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="text-muted-foreground px-4 pb-4 text-sm text-pretty">{a}</p>
              </details>
            ))}
          </div>
        </section>
      ))}
    </section>
  )
}

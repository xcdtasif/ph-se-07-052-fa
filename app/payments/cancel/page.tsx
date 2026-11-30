import { CircleSlash } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"

import { PageHeader } from "@/components/shared/page-header"
import { buttonVariants } from "@/components/ui/button"
import { CONNECTION_HREF } from "@/lib/service-requests"

import { PaymentNote, PaymentOutcome } from "../_components/payment-outcome"

export const metadata: Metadata = {
  title: "Payment",
}

/*
Stripe sends the user here from a service fee checkout's back link (an application's returns to
its status page). The checkout stays open, and the connection page's Pay button returns to it
until it expires
*/
export default function PaymentCancelPage() {
  return (
    <section className="mx-auto flex w-full max-w-lg flex-col gap-6">
      <PageHeader title="Payment" />
      <PaymentOutcome
        icon={CircleSlash}
        iconClassName="text-muted-foreground"
        title="Payment cancelled"
        action={
          <Link
            href={CONNECTION_HREF}
            className={buttonVariants({ size: "sm", className: "text-sm" })}
          >
            View your connection
          </Link>
        }
      >
        <PaymentNote>
          You weren&apos;t charged. You can pay later from your connection page.
        </PaymentNote>
      </PaymentOutcome>
    </section>
  )
}

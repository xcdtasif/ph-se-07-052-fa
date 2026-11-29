"use client"

import { CreditCard } from "lucide-react"

import { payApplicationAction } from "@/app/applications/_actions/pay-action"
import { rowIconClass, useRowIcons } from "@/components/shared/row-actions"
import { Button } from "@/components/ui/button"
import { useServerSubmit } from "@/hooks/use-server-submit"
import { formatBdt } from "@/lib/format"

/*
"Pay" alone, as the fee always shows beside it: in the job card's heading, the status page's
table, a row's Fee column. In a row's actions it's a card icon, named with the fee
*/
export function PayApplicationButton({ statusToken, fee }: { statusToken: string; fee: number }) {
  // Sends the payer to Stripe's checkout; only a failure comes back, as a toast
  const { submit, pending } = useServerSubmit(() => payApplicationAction(statusToken))
  const icons = useRowIcons()

  if (icons) {
    const label = `Pay ${formatBdt(fee)}`

    return (
      <button
        type="button"
        disabled={pending}
        onClick={() => void submit({})}
        aria-label={label}
        title={label}
        className={rowIconClass()}
      >
        <CreditCard aria-hidden="true" />
      </button>
    )
  }

  return (
    <Button
      type="button"
      size="sm"
      disabled={pending}
      onClick={() => void submit({})}
      className="text-sm"
    >
      {pending ? "Opening payment…" : "Pay"}
    </Button>
  )
}

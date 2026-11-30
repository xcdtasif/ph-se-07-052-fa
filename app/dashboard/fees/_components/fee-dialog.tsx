"use client"

import { Pencil } from "lucide-react"
import { useRef, useState } from "react"

import { blurThenChange, submitWith, useAppForm } from "@/components/form/app-form"
import { ActionTrigger } from "@/components/shared/row-actions"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { FieldGroup } from "@/components/ui/field"
import { useServerSubmit } from "@/hooks/use-server-submit"
import { NO_AUTOFILL } from "@/lib/form"
import { SERVICE_REQUEST_LABELS } from "@/lib/service-requests"
import type { ServiceFee } from "@/lib/types"

import { updateFeeAction } from "../_actions/fee-actions"
import { feeSchema } from "../_schemas/fee-schema"

export function FeeDialog({ fee }: { fee: ServiceFee }) {
  const [open, setOpen] = useState(false)
  const popupRef = useRef<HTMLDivElement>(null)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <ActionTrigger
        label="Edit"
        icon={<Pencil />}
        trigger={<Button variant="outline" size="xs" />}
      />
      <DialogContent ref={popupRef} initialFocus={popupRef} className="grid-cols-1 sm:max-w-md">
        <FeeForm fee={fee} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}

// Inside the dialog, so each opening starts from the fee as it is now
function FeeForm({ fee, onDone }: { fee: ServiceFee; onDone: () => void }) {
  const server = useServerSubmit((formData) => updateFeeAction(fee.type, formData), onDone)

  const form = useAppForm({
    defaultValues: { amount: String(fee.amount) },
    validationLogic: blurThenChange,
    validators: { onDynamic: feeSchema },
    listeners: { onChange: ({ fieldApi }) => server.clearError(fieldApi.name) },
    onSubmit: ({ value }) => server.submit(value),
  })

  return (
    <form noValidate onSubmit={submitWith(form)} className="grid grid-cols-1 gap-4">
      <DialogHeader>
        <DialogTitle>{SERVICE_REQUEST_LABELS[fee.type]} fee</DialogTitle>
        <DialogDescription>
          Requests approved from now on charge the new fee. Ones already approved keep theirs.
        </DialogDescription>
      </DialogHeader>

      <FieldGroup>
        <form.AppField name="amount">
          {(field) => (
            <field.TextField
              id={`fee-${fee.type}`}
              label="Fee (BDT)"
              inputMode="numeric"
              maxLength={5}
              {...NO_AUTOFILL}
              serverErrors={server.errors?.amount}
              className="text-center tabular-nums"
            />
          )}
        </form.AppField>
      </FieldGroup>

      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" disabled={server.pending}>
          {server.pending ? "Saving…" : "Save"}
        </Button>
      </DialogFooter>
    </form>
  )
}

"use client"

import { MapPinPen, Unplug } from "lucide-react"
import { useRef } from "react"
import { z } from "zod"

import { blurThenChange, submitWith, useAppForm } from "@/components/form/app-form"
import { ActionDialog } from "@/components/shared/row-actions"
import { Button } from "@/components/ui/button"
import {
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
import type { Customer } from "@/lib/types"

import { correctAddressAction, disconnectCustomerAction } from "../_actions/customer-actions"
import { addressSchema, disconnectSchema, type CustomerField } from "../_schemas/customer-schema"

// Each schema takes the other dialog's field too, unchecked, since the form holds both
const DIALOGS = {
  address: {
    trigger: "Edit address",
    title: "Correct address",
    note: "Fix a typo or a missing detail in the same area. A new place is a move request.",
    field: "address",
    label: "Address",
    maxLength: 200,
    submit: "Save",
    action: correctAddressAction,
    schema: addressSchema.extend({ reason: z.string() }),
  },
  disconnect: {
    trigger: "Disconnect",
    title: "Disconnect customer",
    note: "This ends the connection now, frees its meter and cancels any open request.",
    field: "reason",
    label: "Reason",
    maxLength: 500,
    submit: "Disconnect",
    action: disconnectCustomerAction,
    schema: disconnectSchema.extend({ address: z.string() }),
  },
} as const satisfies Record<string, { field: CustomerField } & Record<string, unknown>>

/*
Correcting the address starts from the one on record; disconnecting asks why. A failed submit
keeps what was typed
*/
export function CustomerDialog({
  customer,
  kind,
}: {
  customer: Customer
  kind: keyof typeof DIALOGS
}) {
  const dialog = DIALOGS[kind]
  const popupRef = useRef<HTMLDivElement>(null)

  return (
    <ActionDialog
      label={dialog.trigger}
      icon={kind === "disconnect" ? <Unplug /> : <MapPinPen />}
      destructive={kind === "disconnect"}
      trigger={<Button variant="outline" size="xs" />}
    >
      {(close) => (
        <DialogContent ref={popupRef} initialFocus={popupRef} className="grid-cols-1 sm:max-w-md">
          <CustomerForm customer={customer} kind={kind} onDone={close} />
        </DialogContent>
      )}
    </ActionDialog>
  )
}

// Inside the dialog, so each opening starts from the address on record, or an empty reason
function CustomerForm({
  customer,
  kind,
  onDone,
}: {
  customer: Customer
  kind: keyof typeof DIALOGS
  onDone: () => void
}) {
  const dialog = DIALOGS[kind]
  const server = useServerSubmit<CustomerField>(
    (formData) => dialog.action(customer.id, formData),
    onDone,
  )

  const form = useAppForm({
    defaultValues: { address: customer.address, reason: "" },
    validationLogic: blurThenChange,
    validators: { onDynamic: dialog.schema },
    listeners: { onChange: ({ fieldApi }) => server.clearError(fieldApi.name) },
    onSubmit: ({ value }) => server.submit({ [dialog.field]: value[dialog.field] }),
  })

  return (
    <form noValidate onSubmit={submitWith(form)} className="grid grid-cols-1 gap-4">
      <DialogHeader>
        <DialogTitle>{dialog.title}</DialogTitle>
        <DialogDescription>{dialog.note}</DialogDescription>
      </DialogHeader>

      <FieldGroup>
        <form.AppField name={dialog.field}>
          {(field) => (
            <field.TextField
              id={`${dialog.field}-${customer.id}`}
              label={dialog.label}
              maxLength={dialog.maxLength}
              {...NO_AUTOFILL}
              serverErrors={server.errors?.[dialog.field]}
              className="text-center"
            />
          )}
        </form.AppField>
      </FieldGroup>

      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" disabled={server.pending}>
          {server.pending ? "Saving…" : dialog.submit}
        </Button>
      </DialogFooter>
    </form>
  )
}

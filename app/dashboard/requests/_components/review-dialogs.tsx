"use client"

import { Check, X } from "lucide-react"
import { useRef } from "react"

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
import type { ReviewServiceRequest } from "@/lib/types"

import { approveRequestAction, rejectRequestAction } from "../_actions/review-actions"
import { approveSchema, rejectSchema } from "../_schemas/review-schema"

// Who asked for what, at the top of both dialogs
const APPROVE_NOTES: Record<ReviewServiceRequest["type"], string> = {
  CONNECTION:
    "Enter the meter being installed. The customer pays the connection fee, then it's connected.",
  MOVE: "Enter the meter at the new address. The customer pays the move fee, then the move is made.",
  METER_CHANGE: "Enter the new meter. The customer pays the fee, then the meter is switched.",
  DISCONNECTION: "This ends the connection now and frees its meter. There's no fee.",
}

type ReviewFormProps = { request: ReviewServiceRequest; onDone: () => void }

// Each dialog's form lives inside its content, so each opening starts afresh
export function ApproveRequestDialog({ request }: { request: ReviewServiceRequest }) {
  const popupRef = useRef<HTMLDivElement>(null)

  return (
    <ActionDialog label="Approve" icon={<Check />} trigger={<Button variant="outline" size="xs" />}>
      {(close) => (
        <DialogContent ref={popupRef} initialFocus={popupRef} className="grid-cols-1 sm:max-w-md">
          {request.type === "DISCONNECTION" ? (
            <DisconnectForm request={request} onDone={close} />
          ) : (
            <ApproveForm request={request} onDone={close} />
          )}
        </DialogContent>
      )}
    </ActionDialog>
  )
}

// Every type but a disconnection takes the meter
function ApproveForm({ request, onDone }: ReviewFormProps) {
  const server = useServerSubmit(
    (formData) => approveRequestAction(request.id, true, formData),
    onDone,
  )

  const form = useAppForm({
    defaultValues: { meterNumber: "" },
    validationLogic: blurThenChange,
    validators: { onDynamic: approveSchema },
    listeners: { onChange: ({ fieldApi }) => server.clearError(fieldApi.name) },
    onSubmit: ({ value }) => server.submit(value),
  })

  return (
    <form noValidate onSubmit={submitWith(form)} className="grid grid-cols-1 gap-4">
      <DialogHeader>
        <DialogTitle>Approve request</DialogTitle>
        <DialogDescription>{APPROVE_NOTES[request.type]}</DialogDescription>
      </DialogHeader>

      <FieldGroup>
        <form.AppField name="meterNumber">
          {(field) => (
            <field.TextField
              id={`meter-${request.id}`}
              label="Meter number"
              inputMode="numeric"
              maxLength={12}
              {...NO_AUTOFILL}
              serverErrors={server.errors?.meterNumber}
              className="text-center tabular-nums"
            />
          )}
        </form.AppField>
      </FieldGroup>

      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" disabled={server.pending}>
          {server.pending ? "Saving…" : "Approve"}
        </Button>
      </DialogFooter>
    </form>
  )
}

// A disconnection has nothing to fill in: approving it ends the connection at once
function DisconnectForm({ request, onDone }: ReviewFormProps) {
  const server = useServerSubmit(
    (formData) => approveRequestAction(request.id, false, formData),
    onDone,
  )

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        void server.submit({})
      }}
      className="grid grid-cols-1 gap-4"
    >
      <DialogHeader>
        <DialogTitle>Disconnect</DialogTitle>
        <DialogDescription>{APPROVE_NOTES[request.type]}</DialogDescription>
      </DialogHeader>

      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" disabled={server.pending}>
          {server.pending ? "Saving…" : "Disconnect"}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function RejectRequestDialog({ request }: { request: ReviewServiceRequest }) {
  const popupRef = useRef<HTMLDivElement>(null)

  return (
    <ActionDialog
      label="Reject"
      icon={<X />}
      destructive
      trigger={<Button variant="outline" size="xs" />}
    >
      {(close) => (
        <DialogContent ref={popupRef} initialFocus={popupRef} className="grid-cols-1 sm:max-w-md">
          <RejectForm request={request} onDone={close} />
        </DialogContent>
      )}
    </ActionDialog>
  )
}

function RejectForm({ request, onDone }: ReviewFormProps) {
  const server = useServerSubmit((formData) => rejectRequestAction(request.id, formData), onDone)

  const form = useAppForm({
    defaultValues: { reason: "" },
    validationLogic: blurThenChange,
    validators: { onDynamic: rejectSchema },
    listeners: { onChange: ({ fieldApi }) => server.clearError(fieldApi.name) },
    onSubmit: ({ value }) => server.submit(value),
  })

  return (
    <form noValidate onSubmit={submitWith(form)} className="grid grid-cols-1 gap-4">
      <DialogHeader>
        <DialogTitle>Reject request</DialogTitle>
        <DialogDescription>The customer sees your reason.</DialogDescription>
      </DialogHeader>

      <FieldGroup>
        <form.AppField name="reason">
          {(field) => (
            <field.TextField
              id={`reason-${request.id}`}
              label="Reason"
              maxLength={500}
              {...NO_AUTOFILL}
              serverErrors={server.errors?.reason}
              className="text-center"
            />
          )}
        </form.AppField>
      </FieldGroup>

      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" disabled={server.pending}>
          {server.pending ? "Saving…" : "Reject"}
        </Button>
      </DialogFooter>
    </form>
  )
}

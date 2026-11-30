"use client"

import { Check, X } from "lucide-react"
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
import type { ZoneOutageReport } from "@/lib/types"

import { confirmOutageAction, dismissReportAction } from "../_actions/triage-actions"
import { confirmSchema, dismissSchema, type TriageField } from "../_schemas/triage-schema"

// Each schema takes the other dialog's field too, unchecked, since the form holds both
const DIALOGS = {
  confirm: {
    trigger: "Confirm",
    title: "Confirm outage",
    field: "note",
    label: "Note for the public (optional)",
    submit: "Confirm outage",
    action: confirmOutageAction,
    schema: confirmSchema.extend({ reason: z.string() }),
    note: "This starts an outage in the area and links every pending report there. Assign a technician next.",
  },
  dismiss: {
    trigger: "Dismiss",
    title: "Dismiss report",
    field: "reason",
    label: "Reason",
    submit: "Dismiss",
    action: dismissReportAction,
    schema: dismissSchema.extend({ note: z.string() }),
    note: "Not an outage, e.g. scheduled load shedding. The customer sees your reason.",
  },
} as const

/*
Confirming an outage from a pending report, or dismissing it; one text field each, centred like
the other dialogs
*/
export function TriageDialog({
  report,
  kind,
}: {
  report: ZoneOutageReport
  kind: keyof typeof DIALOGS
}) {
  const popupRef = useRef<HTMLDivElement>(null)

  return (
    <ActionDialog
      label={DIALOGS[kind].trigger}
      icon={kind === "dismiss" ? <X /> : <Check />}
      destructive={kind === "dismiss"}
      trigger={<Button variant="outline" size="xs" />}
    >
      {(close) => (
        <DialogContent ref={popupRef} initialFocus={popupRef} className="grid-cols-1 sm:max-w-md">
          <TriageForm report={report} kind={kind} onDone={close} />
        </DialogContent>
      )}
    </ActionDialog>
  )
}

// Inside the dialog, so each opening starts empty
function TriageForm({
  report,
  kind,
  onDone,
}: {
  report: ZoneOutageReport
  kind: keyof typeof DIALOGS
  onDone: () => void
}) {
  const dialog = DIALOGS[kind]
  const server = useServerSubmit<TriageField>(
    (formData) => dialog.action(report.id, formData),
    onDone,
  )

  const form = useAppForm({
    defaultValues: { note: "", reason: "" },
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
              id={`${dialog.field}-${report.id}`}
              label={dialog.label}
              maxLength={500}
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

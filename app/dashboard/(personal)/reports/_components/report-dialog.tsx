"use client"

import { useRef, useState } from "react"

import { blurThenChange, submitWith, useAppForm } from "@/components/form/app-form"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { FieldGroup } from "@/components/ui/field"
import { useServerSubmit } from "@/hooks/use-server-submit"
import { NO_AUTOFILL } from "@/lib/form"

import { reportOutageAction } from "../_actions/report-actions"
import { reportSchema } from "../_schemas/report-schema"

// The report is for the customer's own area, so the note is all there is to fill in
export function ReportDialog({ areaName }: { areaName: string }) {
  const [open, setOpen] = useState(false)
  const popupRef = useRef<HTMLDivElement>(null)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" className="text-sm" />}>
        Report an outage
      </DialogTrigger>
      {/* Focuses the dialog itself, like the apply dialog, so the keyboard doesn't pop up on phones */}
      <DialogContent ref={popupRef} initialFocus={popupRef} className="grid-cols-1 sm:max-w-md">
        <ReportForm areaName={areaName} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}

// Inside the dialog, so each opening starts empty
function ReportForm({ areaName, onDone }: { areaName: string; onDone: () => void }) {
  const server = useServerSubmit(reportOutageAction, onDone)

  const form = useAppForm({
    defaultValues: { description: "" },
    validationLogic: blurThenChange,
    validators: { onDynamic: reportSchema },
    listeners: { onChange: ({ fieldApi }) => server.clearError(fieldApi.name) },
    onSubmit: ({ value }) => server.submit(value),
  })

  return (
    <form noValidate onSubmit={submitWith(form)} className="grid grid-cols-1 gap-4">
      <DialogTitle className="sr-only">Report an outage in {areaName}</DialogTitle>

      <FieldGroup>
        <form.AppField name="description">
          {(field) => (
            <field.TextField
              label="Note"
              maxLength={500}
              {...NO_AUTOFILL}
              serverErrors={server.errors?.description}
              className="text-center"
            />
          )}
        </form.AppField>
      </FieldGroup>

      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" disabled={server.pending}>
          {server.pending ? "Reporting…" : "Report"}
        </Button>
      </DialogFooter>
    </form>
  )
}

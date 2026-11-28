"use client"

import { useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { useFormAction } from "@/hooks/use-form-action"
import { NO_AUTOFILL } from "@/lib/form"
import { cn } from "@/lib/utils"

import { reportOutageAction, type ReportField } from "../_actions/report-actions"

const toErrors = (messages?: string[]) => messages?.map((message) => ({ message }))

// The report is for the customer's own area, so the note is all there is to fill in
export function ReportDialog({ areaName }: { areaName: string }) {
  const [open, setOpen] = useState(false)
  const popupRef = useRef<HTMLDivElement>(null)
  const [state, formAction, pending, formProps] = useFormAction<ReportField>(
    reportOutageAction,
    () => setOpen(false),
  )
  const errors = state.fieldErrors

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" className="text-sm" />}>
        Report an outage
      </DialogTrigger>
      {/* Focuses the dialog itself, not the note, so the placeholder shows until a click */}
      <DialogContent ref={popupRef} initialFocus={popupRef} className="grid-cols-1 sm:max-w-md">
        <form action={formAction} {...formProps} noValidate className="grid grid-cols-1 gap-4">
          <DialogHeader>
            <DialogTitle>Report an outage</DialogTitle>
            <DialogDescription>
              Your power is out in {areaName}, with no load shedding scheduled.
            </DialogDescription>
          </DialogHeader>

          <FieldGroup>
            <Field data-invalid={Boolean(errors?.description)}>
              <FieldLabel htmlFor="description">Note (optional)</FieldLabel>
              <textarea
                id="description"
                name="description"
                rows={4}
                maxLength={500}
                {...NO_AUTOFILL}
                placeholder="No power since the evening, the whole lane is dark"
                defaultValue={state.values?.description}
                aria-invalid={Boolean(errors?.description)}
                className={cn(
                  "border-input dark:bg-input/30 placeholder:text-muted-foreground w-full resize-none rounded-lg border bg-transparent px-2.5 py-1.5 text-sm transition-colors outline-none focus:placeholder:text-transparent",
                  "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-3",
                  "aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 aria-invalid:ring-3",
                )}
              />
              <FieldError errors={toErrors(errors?.description)} />
            </Field>
          </FieldGroup>

          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" disabled={pending}>
              {pending ? "Reporting…" : "Report"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

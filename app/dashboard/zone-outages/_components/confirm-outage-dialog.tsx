"use client"

import { useStore } from "@tanstack/react-form"
import { useRef, useState } from "react"

import { blurThenChange, submitWith, useAppForm } from "@/components/form/app-form"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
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
import { FieldError, FieldGroup, FieldLegend, FieldSet } from "@/components/ui/field"
import { useServerSubmit } from "@/hooks/use-server-submit"
import { NO_AUTOFILL } from "@/lib/form"
import type { Area } from "@/lib/types"

import { confirmAreasOutageAction } from "../_actions/confirm-actions"
import { confirmOutageSchema } from "../_schemas/outage-schemas"

/*
Starts an outage nobody has reported yet, e.g. a feeder trip seen at the substation: the zone's
areas by feeder, with those already in an active outage shown but not pickable
*/
export function ConfirmOutageDialog({
  areas,
  busyAreaIds,
}: {
  areas: Area[]
  busyAreaIds: string[]
}) {
  const [open, setOpen] = useState(false)
  const popupRef = useRef<HTMLDivElement>(null)
  const server = useServerSubmit(confirmAreasOutageAction, () => {
    setOpen(false)
    form.reset()
  })

  const form = useAppForm({
    defaultValues: { areaIds: [] as string[], note: "" },
    validationLogic: blurThenChange,
    validators: { onDynamic: confirmOutageSchema },
    listeners: { onChange: ({ fieldApi }) => server.clearError(fieldApi.name) },
    onSubmit: ({ value }) => server.submit(value),
  })

  const submitted = useStore(form.store, (state) => state.submissionAttempts > 0)
  const busy = new Set(busyAreaIds)
  const feeders = [...new Map(areas.map((area) => [area.feeder.id, area.feeder])).values()]

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" />}>Confirm outage</DialogTrigger>
      <DialogContent ref={popupRef} initialFocus={popupRef} className="grid-cols-1 sm:max-w-md">
        <form noValidate onSubmit={submitWith(form)} className="grid grid-cols-1 gap-4">
          <DialogHeader>
            <DialogTitle>Confirm outage</DialogTitle>
            <DialogDescription>
              For a fault no one has reported yet. Pending reports in these areas are linked to it,
              and it shows on the public status page.
            </DialogDescription>
          </DialogHeader>

          <FieldGroup>
            {/* Checkboxes, so built here; a pick counts as leaving the field */}
            <form.Field name="areaIds">
              {(field) => {
                const errors = [
                  ...(submitted || field.state.meta.isBlurred ? field.state.meta.errors : []),
                  ...(server.errors?.areaIds ?? []).map((message) => ({ message })),
                ] as { message?: string }[]
                const invalid = errors.length > 0

                return (
                  <FieldSet data-invalid={invalid}>
                    <FieldLegend variant="label" className="text-center">
                      Areas
                    </FieldLegend>
                    <div className="flex max-h-64 flex-col gap-4 overflow-y-auto">
                      {feeders.map((feeder) => (
                        <div key={feeder.id} className="flex flex-col gap-2">
                          <p className="text-muted-foreground text-xs">
                            {feeder.name} ({feeder.code})
                          </p>
                          {areas
                            .filter((area) => area.feeder.id === feeder.id)
                            .map((area) => (
                              <label
                                key={area.id}
                                className="flex items-center gap-2 text-sm has-disabled:opacity-50"
                              >
                                <Checkbox
                                  name="areaIds"
                                  value={area.id}
                                  checked={field.state.value.includes(area.id)}
                                  disabled={busy.has(area.id)}
                                  aria-invalid={invalid}
                                  onCheckedChange={(checked) => {
                                    field.handleChange(
                                      checked
                                        ? [...field.state.value, area.id]
                                        : field.state.value.filter((id) => id !== area.id),
                                    )
                                    field.handleBlur()
                                  }}
                                />
                                {area.name}
                                {busy.has(area.id) && (
                                  <span className="text-muted-foreground">(active outage)</span>
                                )}
                              </label>
                            ))}
                        </div>
                      ))}
                    </div>
                    <FieldError errors={invalid ? errors : undefined} />
                  </FieldSet>
                )
              }}
            </form.Field>

            <form.AppField name="note">
              {(field) => (
                <field.TextField
                  id="outage-note"
                  label="Public note (optional)"
                  maxLength={500}
                  {...NO_AUTOFILL}
                  className="text-center"
                  serverErrors={server.errors?.note}
                />
              )}
            </form.AppField>
          </FieldGroup>

          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" disabled={server.pending}>
              {server.pending ? "Saving…" : "Confirm"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

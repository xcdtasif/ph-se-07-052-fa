"use client"

import { UserPlus, UserRoundPen } from "lucide-react"
import { useState } from "react"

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
import type { Employee, Outage } from "@/lib/types"

import { assignTechnicianAction } from "../_actions/assign-actions"
import { assignSchema } from "../_schemas/outage-schemas"

/*
Picks a technician of the zone. One already on another job can't take this one, so it shows but
can't be chosen; the one on this outage is left out when reassigning
*/
export function AssignDialog({
  outage,
  areaNames,
  technicians,
}: {
  outage: Outage
  areaNames: string
  technicians: Employee[]
}) {
  const [open, setOpen] = useState(false)
  const reassigning = outage.status === "ASSIGNED"
  const server = useServerSubmit(
    (formData) => assignTechnicianAction(outage.id, formData),
    () => {
      setOpen(false)
      // The one just assigned isn't a choice next time
      form.reset()
    },
  )

  const form = useAppForm({
    defaultValues: { technicianId: "" },
    validationLogic: blurThenChange,
    validators: { onDynamic: assignSchema },
    listeners: { onChange: ({ fieldApi }) => server.clearError(fieldApi.name) },
    onSubmit: ({ value }) => server.submit(value),
  })

  const options = technicians
    .filter(({ activeJob }) => activeJob?.id !== outage.id)
    .map((technician) => ({
      value: technician.id,
      label: technician.activeJob
        ? `${technician.user.name} (on another job)`
        : technician.user.name,
      disabled: Boolean(technician.activeJob),
    }))

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <ActionTrigger
        label={reassigning ? "Reassign" : "Assign"}
        icon={reassigning ? <UserRoundPen /> : <UserPlus />}
        trigger={<Button variant="outline" size="xs" />}
      />
      <DialogContent className="grid-cols-1 sm:max-w-md">
        <form noValidate onSubmit={submitWith(form)} className="grid grid-cols-1 gap-4">
          <DialogHeader>
            <DialogTitle>{reassigning ? "Reassign technician" : "Assign technician"}</DialogTitle>
            <DialogDescription>
              {areaNames}.{" "}
              {reassigning
                ? "Work hasn't started, so it can go to someone else."
                : "The technician starts work, then restores power."}
            </DialogDescription>
          </DialogHeader>

          <FieldGroup>
            <form.AppField name="technicianId">
              {(field) => (
                <field.SelectField
                  id={`technician-${outage.id}`}
                  label="Technician"
                  placeholder="Choose a technician"
                  options={options}
                  centered
                  serverErrors={server.errors?.technicianId}
                />
              )}
            </form.AppField>
          </FieldGroup>

          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" disabled={server.pending}>
              {server.pending ? "Saving…" : reassigning ? "Reassign" : "Assign"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

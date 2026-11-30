"use client"

import { Play, PlugZap } from "lucide-react"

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
import { CAUSE_LABELS } from "@/lib/outage-causes"
import { OUTAGE_CAUSES, type Outage } from "@/lib/types"

import { updateOutageStatusAction } from "../_actions/outage-actions"
import { outageStatusSchema, type OutageStep } from "../_schemas/outage-status-schema"

const STEPS: Record<
  OutageStep,
  { trigger: string; title: string; submit: string; pending: string }
> = {
  IN_PROGRESS: {
    trigger: "Start",
    title: "Start work",
    submit: "Start work",
    pending: "Starting…",
  },
  RESTORED: {
    trigger: "Restore",
    title: "Restore power",
    submit: "Power is back",
    pending: "Saving…",
  },
}

/*
What the step asks for. Restoring needs a cause, the one set at the start by default; before work
starts, only a temporary trip that cleared by itself can be restored
*/
const causeChoice = (outage: Outage, step: OutageStep) => {
  if (step === "IN_PROGRESS") {
    return {
      causes: OUTAGE_CAUSES,
      required: false,
      description:
        "Set the cause now if you already know it; it's needed by the time power is back.",
    }
  }

  if (outage.status === "ASSIGNED") {
    return {
      causes: ["TEMPORARY_TRIP"] as const,
      required: true,
      description: "Work hasn't started, so only a temporary trip that cleared can be restored.",
    }
  }

  return {
    causes: OUTAGE_CAUSES,
    required: true,
    description: "Power is back in every area of this outage.",
  }
}

type OutageStatusDialogProps = {
  outage: Outage
  step: OutageStep
}

/*
The usual next step is the primary button: Start before work starts (restoring then is only for a
temporary trip that cleared), Restore once it has
*/
const isNextStep = (outage: Outage, step: OutageStep) =>
  step === "IN_PROGRESS" || outage.status !== "ASSIGNED"

export function OutageStatusDialog(props: OutageStatusDialogProps) {
  const variant = isNextStep(props.outage, props.step) ? "default" : "outline"

  return (
    <ActionDialog
      label={STEPS[props.step].trigger}
      icon={props.step === "IN_PROGRESS" ? <Play /> : <PlugZap />}
      primary={variant === "default"}
      trigger={<Button variant={variant} size="xs" />}
    >
      {(close) => (
        <DialogContent className="grid-cols-1 sm:max-w-md">
          <OutageStatusForm {...props} onDone={close} />
        </DialogContent>
      )}
    </ActionDialog>
  )
}

// Inside the dialog's content, so each opening starts afresh
function OutageStatusForm({
  outage,
  step,
  onDone,
}: OutageStatusDialogProps & { onDone: () => void }) {
  const { title, submit, pending: pendingLabel } = STEPS[step]
  const { causes, required, description } = causeChoice(outage, step)
  const server = useServerSubmit(
    (formData) => updateOutageStatusAction(outage.id, step, required, formData),
    onDone,
  )
  // Starting work can leave the cause unset ("Not known yet"); restoring can't
  const options = [
    ...(required ? [] : [{ label: "Not known yet", value: "" }]),
    ...causes.map((value) => ({ label: CAUSE_LABELS[value], value })),
  ]

  const form = useAppForm({
    defaultValues: { cause: causes.length === 1 ? causes[0] : (outage.cause ?? "") } as {
      cause: string
    },
    validationLogic: blurThenChange,
    validators: { onDynamic: outageStatusSchema(required) },
    listeners: { onChange: ({ fieldApi }) => server.clearError(fieldApi.name) },
    onSubmit: ({ value }) => server.submit(value),
  })

  return (
    <form noValidate onSubmit={submitWith(form)} className="grid grid-cols-1 gap-4">
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>

      <FieldGroup>
        <form.AppField name="cause">
          {(field) => (
            <field.SelectField
              id={`cause-${outage.id}`}
              label={required ? "Cause" : "Cause (optional)"}
              options={options}
              placeholder={required ? "Choose the cause" : "Not known yet"}
              centered
              serverErrors={server.errors?.cause}
            />
          )}
        </form.AppField>
      </FieldGroup>

      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" disabled={server.pending}>
          {server.pending ? pendingLabel : submit}
        </Button>
      </DialogFooter>
    </form>
  )
}

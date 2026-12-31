"use client"

import { Pencil, X } from "lucide-react"

import { blurThenChange, RowErrors, submitWith, useAppForm } from "@/components/form/app-form"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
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
import { dhakaDayOf, dhakaEndTimeOf, dhakaTimeOf } from "@/lib/dhaka"
import { formText } from "@/lib/form"
import type { Feeder, Schedule } from "@/lib/types"

import {
  cancelSlotAction,
  confirmDayAction,
  createSlotAction,
  updateSlotAction,
} from "../_actions/slot-actions"
import { createSlotSchema, updateSlotSchema } from "../_schemas/slot-schema"
import { useCloseBlockDialog, useSlotClash } from "./slot-blocks"

type ScheduleSlot = Schedule["slots"][number]

type SlotValues = { feederId?: string; date: string; start: string; end: string }

type SlotDialogProps = {
  feeders?: Pick<Feeder, "id" | "name" | "code">[]
  slot?: ScheduleSlot
  defaultDate?: string
}

/*
Adds a tentative slot on one of the zone's feeders (no `slot`), or moves a tentative one. Times are
Dhaka times, ending by midnight (24:00) on the day. The form lives inside the dialog's
content, so each opening starts afresh
*/
export function SlotDialog(props: SlotDialogProps) {
  const editing = Boolean(props.slot)

  return (
    <ActionDialog
      label={editing ? "Edit" : "Add slot"}
      icon={<Pencil />}
      trigger={<Button variant={editing ? "outline" : "default"} size={editing ? "xs" : "sm"} />}
    >
      {(close) => (
        <DialogContent className="grid-cols-1 sm:max-w-md">
          <SlotForm {...props} onDone={close} />
        </DialogContent>
      )}
    </ActionDialog>
  )
}

function SlotForm({
  feeders,
  slot,
  defaultDate,
  onDone,
}: SlotDialogProps & { onDone: () => void }) {
  const { setClash } = useSlotClash()
  const closeBlockDialog = useCloseBlockDialog()

  /*
  A refusal on the start is an overlap (or a start in the past, which overlaps nothing on the
  timeline): the window is kept, so the slot it overlaps is outlined
  */
  const save = async (formData: FormData) => {
    const state = slot
      ? await updateSlotAction(slot.id, formData)
      : await createSlotAction(formData)
    const window = (slot ? updateSlotSchema : createSlotSchema).safeParse(
      Object.fromEntries(formData),
    )

    if (!state.success && state.fieldErrors?.start && window.success) {
      setClash({
        feederId: slot?.feederId ?? formText(formData, "feederId"),
        startsAt: window.data.startsAt,
        endsAt: window.data.endsAt,
        exceptId: slot?.id,
      })
    }

    return state
  }

  const server = useServerSubmit(save, () => {
    setClash(null)
    onDone()
    closeBlockDialog()
  })
  const options = (feeders ?? []).map((feeder) => ({
    label: `${feeder.name} (${feeder.code})`,
    value: feeder.id,
  }))
  const id = slot?.id ?? "new"

  // A slot being moved keeps its feeder, so only a new one has the feeder field
  const defaultValues: SlotValues = {
    ...(!slot && { feederId: "" }),
    date: slot ? dhakaDayOf(slot.startsAt) : (defaultDate ?? ""),
    start: slot ? dhakaTimeOf(slot.startsAt) : "",
    end: slot ? dhakaEndTimeOf(slot.startsAt, slot.endsAt) : "",
  }

  const form = useAppForm({
    defaultValues,
    validationLogic: blurThenChange,
    validators: { onDynamic: slot ? updateSlotSchema : createSlotSchema },
    listeners: { onChange: ({ fieldApi }) => server.clearError(fieldApi.name) },
    onSubmit: ({ value }) => server.submit(value),
  })

  return (
    <form noValidate onSubmit={submitWith(form)} className="grid grid-cols-1 gap-4">
      <DialogHeader>
        <DialogTitle>{slot ? "Move slot" : "Add slot"}</DialogTitle>
        <DialogDescription>
          {slot
            ? "Only a tentative slot can move; a confirmed one is cancelled and added again."
            : "A tentative slot: the forecast, until you confirm its day."}{" "}
          Times are Dhaka times; a slot ends by midnight (24:00).
        </DialogDescription>
      </DialogHeader>

      <FieldGroup>
        {!slot && (
          <form.AppField name="feederId">
            {(field) => (
              <field.SelectField
                id="slot-feeder"
                label="Feeder"
                options={options}
                placeholder="Choose a feeder"
                centered
                serverErrors={server.errors?.feederId}
              />
            )}
          </form.AppField>
        )}

        <form.AppField name="date">
          {(field) => (
            <field.DateField
              id={`slot-date-${id}`}
              label="Day"
              centered
              serverErrors={server.errors?.date}
            />
          )}
        </form.AppField>

        {/* Side by side, so their errors share one row under both */}
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-4">
            <form.AppField name="start">
              {(field) => (
                <field.TimeField
                  id={`slot-start-${id}`}
                  label="Starts"
                  centered
                  errorsInRow="always"
                  serverErrors={server.errors?.start}
                />
              )}
            </form.AppField>
            <form.AppField name="end">
              {(field) => (
                <field.TimeField
                  id={`slot-end-${id}`}
                  label="Ends"
                  centered
                  endOfDay
                  errorsInRow="always"
                  serverErrors={server.errors?.end}
                />
              )}
            </form.AppField>
          </div>
          <RowErrors
            form={form}
            fields={[
              { name: "start", serverErrors: server.errors?.start },
              { name: "end", serverErrors: server.errors?.end },
            ]}
          />
        </div>
      </FieldGroup>

      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" disabled={server.pending}>
          {server.pending ? "Saving…" : slot ? "Save" : "Add"}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function CancelSlotDialog({ slot }: { slot: ScheduleSlot }) {
  const closeBlockDialog = useCloseBlockDialog()

  return (
    <ConfirmDialog
      trigger="Cancel slot"
      icon={<X />}
      destructive
      title="Cancel slot"
      description="Customers see it cancelled, so they know the power stays on."
      submit="Cancel slot"
      action={() => cancelSlotAction(slot.id)}
      onSuccess={closeBlockDialog}
    />
  )
}

export function ConfirmDayDialog({ date }: { date: string }) {
  return (
    <ConfirmDialog
      trigger="Confirm day"
      title="Confirm day"
      description="Confirms the day's tentative slots. A confirmed slot can't be moved, only cancelled."
      submit="Confirm"
      action={() => confirmDayAction(date)}
    />
  )
}

"use client"

import { useRef, useState, type ReactNode } from "react"

import { blurThenChange, submitWith, useAppForm } from "@/components/form/app-form"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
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
import { formatBdt } from "@/lib/format"
import type { Area, ServiceRequestType } from "@/lib/types"

import {
  cancelRequestAction,
  payRequestAction,
  requestServiceAction,
} from "../_actions/connection-actions"
import { REQUEST_SCHEMAS } from "../_schemas/request-schema"
import { AreaPicker } from "./area-picker"

// A user with no connection asks for one: where it goes and how to reach them
export function ConnectionRequestForm({
  areas,
  phone,
  fee,
}: {
  areas: Area[]
  phone: string | null
  fee: number | null
}) {
  const server = useServerSubmit((formData) => requestServiceAction("CONNECTION", formData))

  const form = useAppForm({
    defaultValues: { areaId: "", address: "", phone: phone ?? "" },
    validationLogic: blurThenChange,
    validators: { onDynamic: REQUEST_SCHEMAS.CONNECTION },
    listeners: { onChange: ({ fieldApi }) => server.clearError(fieldApi.name) },
    onSubmit: ({ value }) => server.submit(value),
  })

  return (
    <form noValidate onSubmit={submitWith(form)}>
      <FieldGroup>
        <AreaPicker areas={areas} onZoneChange={() => form.setFieldValue("areaId", "")}>
          {(area) => (
            <form.AppField name="areaId">
              {(field) => (
                <field.SelectField label="Area" {...area} serverErrors={server.errors?.areaId} />
              )}
            </form.AppField>
          )}
        </AreaPicker>

        <form.AppField name="address">
          {(field) => (
            <field.TextField
              label="Address"
              maxLength={200}
              {...NO_AUTOFILL}
              serverErrors={server.errors?.address}
            />
          )}
        </form.AppField>

        <form.AppField name="phone">
          {(field) => (
            <field.TextField
              label="Phone"
              type="tel"
              inputMode="tel"
              {...NO_AUTOFILL}
              serverErrors={server.errors?.phone}
            />
          )}
        </form.AppField>

        <p className="text-muted-foreground text-center text-sm">
          {fee === null
            ? "The fee is charged once your Zone Manager approves the request."
            : `The ${formatBdt(fee)} fee is charged once your Zone Manager approves the request.`}
        </p>

        {/* Right under the fields, with no line between: a form's button belongs to its fields */}
        <div className="flex justify-center">
          <Button type="submit" size="sm" disabled={server.pending} className="text-sm">
            {server.pending ? "Sending…" : "Request a connection"}
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}

type DialogType = Exclude<ServiceRequestType, "CONNECTION">

const DIALOGS: Record<DialogType, { trigger: string; title: string; submit: string }> = {
  MOVE: { trigger: "Move", title: "Request a move", submit: "Request" },
  METER_CHANGE: { trigger: "Change meter", title: "Request a meter change", submit: "Request" },
  DISCONNECTION: { trigger: "Disconnect", title: "Request disconnection", submit: "Request" },
}

type RequestFormProps<Type extends DialogType> = {
  type: Type
  areas: Area[]
  fee: number | null
  onDone: () => void
}

/*
A connected customer's move, meter change or disconnection request. A move asks where to; the
others ask why. Fields are centred, as in the other dialogs. The form lives inside the dialog's
content, so each opening starts afresh
*/
export function RequestDialog({ type, areas, fee }: Omit<RequestFormProps<DialogType>, "onDone">) {
  const [open, setOpen] = useState(false)
  const popupRef = useRef<HTMLDivElement>(null)
  const props = { areas, fee, onDone: () => setOpen(false) }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm" className="text-sm" />}>
        {DIALOGS[type].trigger}
      </DialogTrigger>
      <DialogContent ref={popupRef} initialFocus={popupRef} className="grid-cols-1 sm:max-w-md">
        {type === "MOVE" ? (
          <MoveForm {...props} type={type} />
        ) : (
          <ReasonForm {...props} type={type} />
        )}
      </DialogContent>
    </Dialog>
  )
}

function MoveForm({ type, areas, fee, onDone }: RequestFormProps<"MOVE">) {
  const server = useServerSubmit((formData) => requestServiceAction(type, formData), onDone)

  const form = useAppForm({
    defaultValues: { areaId: "", address: "" },
    validationLogic: blurThenChange,
    validators: { onDynamic: REQUEST_SCHEMAS.MOVE },
    listeners: { onChange: ({ fieldApi }) => server.clearError(fieldApi.name) },
    onSubmit: ({ value }) => server.submit(value),
  })

  return (
    <RequestDialogForm type={type} fee={fee} pending={server.pending} onSubmit={submitWith(form)}>
      <AreaPicker areas={areas} onZoneChange={() => form.setFieldValue("areaId", "")} centered>
        {(area) => (
          <form.AppField name="areaId">
            {(field) => (
              <field.SelectField
                label="Area"
                {...area}
                centered
                serverErrors={server.errors?.areaId}
              />
            )}
          </form.AppField>
        )}
      </AreaPicker>

      <form.AppField name="address">
        {(field) => (
          <field.TextField
            id={`address-${type}`}
            label="New address"
            maxLength={200}
            {...NO_AUTOFILL}
            serverErrors={server.errors?.address}
            className="text-center"
          />
        )}
      </form.AppField>
    </RequestDialogForm>
  )
}

function ReasonForm({ type, fee, onDone }: RequestFormProps<"METER_CHANGE" | "DISCONNECTION">) {
  const server = useServerSubmit((formData) => requestServiceAction(type, formData), onDone)

  const form = useAppForm({
    defaultValues: { reason: "" },
    validationLogic: blurThenChange,
    validators: { onDynamic: REQUEST_SCHEMAS[type] },
    listeners: { onChange: ({ fieldApi }) => server.clearError(fieldApi.name) },
    onSubmit: ({ value }) => server.submit(value),
  })

  return (
    <RequestDialogForm type={type} fee={fee} pending={server.pending} onSubmit={submitWith(form)}>
      <form.AppField name="reason">
        {(field) => (
          <field.TextField
            id={`reason-${type}`}
            label="Reason"
            maxLength={500}
            {...NO_AUTOFILL}
            serverErrors={server.errors?.reason}
            className="text-center"
          />
        )}
      </form.AppField>
    </RequestDialogForm>
  )
}

// The dialog's title, the type's fields, what it costs and its buttons
function RequestDialogForm({
  type,
  fee,
  pending,
  onSubmit,
  children,
}: {
  type: DialogType
  fee: number | null
  pending: boolean
  onSubmit: ReturnType<typeof submitWith>
  children: ReactNode
}) {
  return (
    <form noValidate onSubmit={onSubmit} className="grid grid-cols-1 gap-4">
      <DialogTitle>{DIALOGS[type].title}</DialogTitle>

      <FieldGroup>{children}</FieldGroup>

      <p className="text-muted-foreground text-center text-sm">
        {type === "DISCONNECTION"
          ? "Free. Your connection ends once your Zone Manager approves."
          : fee === null
            ? "The fee is charged once your Zone Manager approves."
            : `The ${formatBdt(fee)} fee is charged once your Zone Manager approves.`}
      </p>

      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" disabled={pending}>
          {pending ? "Sending…" : DIALOGS[type].submit}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function CancelRequestButton({ requestId }: { requestId: string }) {
  return (
    <ConfirmDialog
      trigger="Cancel request"
      title="Cancel this request?"
      description="It's withdrawn for good. To ask again, you send a new request."
      submit="Cancel request"
      action={() => cancelRequestAction(requestId)}
      size="sm"
    />
  )
}

// The fee shows in the request's table above, so the button says only Pay
export function PayRequestButton({ requestId }: { requestId: string }) {
  const server = useServerSubmit(() => payRequestAction(requestId))

  return (
    <Button
      size="sm"
      disabled={server.pending}
      className="text-sm"
      onClick={() => void server.submit({})}
    >
      {server.pending ? "Opening payment…" : "Pay"}
    </Button>
  )
}

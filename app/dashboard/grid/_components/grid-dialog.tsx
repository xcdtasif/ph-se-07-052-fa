"use client"

import { Pencil, Plus } from "lucide-react"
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

import { saveGridAction, type GridItem, type GridKind } from "../_actions/grid-actions"
import { codedSchema, namedSchema, type GridField } from "../_schemas/grid-schema"

const LABELS: Record<GridKind, string> = { zone: "zone", feeder: "feeder", area: "area" }

// What each kind's add dialog says it's for; an edit can't move it, so it says nothing of that
const ADD_DESCRIPTIONS: Record<GridKind, string> = {
  zone: "It gets its own Zone Manager and technicians once they're hired.",
  feeder: "Load shedding is scheduled per feeder.",
  area: "Customers pick it for their connection.",
}

const CODE_PLACEHOLDERS = { zone: "GUL", feeder: "MIR-F03" }

/*
Adds a zone, a feeder to a zone or an area to a feeder (`parentId`), or edits
`item`. Zones and feeders have a code too; an area is only renamed. In a zone's or feeder's row
it's an icon, Plus or Pencil (ActionDialog)
*/
export function GridDialog({
  kind,
  item,
  parentId,
}: {
  kind: GridKind
  item?: GridItem
  parentId?: string
}) {
  const popupRef = useRef<HTMLDivElement>(null)

  return (
    <ActionDialog
      label={item ? "Edit" : `Add ${LABELS[kind]}`}
      icon={item ? <Pencil /> : <Plus />}
      trigger={
        // Add zone heads the page; an area's Edit sits in its row, small like every row's buttons
        item ? <Button variant="outline" size="xs" /> : <Button size="sm" />
      }
    >
      {(close) => (
        <DialogContent ref={popupRef} initialFocus={popupRef} className="grid-cols-1 sm:max-w-md">
          <GridForm {...{ kind, item, parentId }} onDone={close} />
        </DialogContent>
      )}
    </ActionDialog>
  )
}

// Inside the dialog, so each opening starts from the item as it is now, or empty
function GridForm({
  kind,
  item,
  parentId,
  onDone,
}: {
  kind: GridKind
  item?: GridItem
  parentId?: string
  onDone: () => void
}) {
  const hasCode = kind !== "area"
  const server = useServerSubmit<GridField>(
    (formData) => saveGridAction(kind, { item, parentId }, formData),
    onDone,
  )

  // An area's form holds an unused code too
  const schema: z.ZodType<unknown, { name: string; code: string }> = hasCode
    ? codedSchema
    : namedSchema.extend({ code: z.string() })

  const form = useAppForm({
    defaultValues: { name: item?.name ?? "", code: item?.code ?? "" },
    validationLogic: blurThenChange,
    validators: { onDynamic: schema },
    listeners: { onChange: ({ fieldApi }) => server.clearError(fieldApi.name) },
    onSubmit: ({ value }) => server.submit(hasCode ? value : { name: value.name }),
  })
  const idPrefix = `${kind}-${item?.id ?? parentId ?? "new"}`
  const label = LABELS[kind]

  return (
    <form noValidate onSubmit={submitWith(form)} className="grid grid-cols-1 gap-4">
      <DialogHeader>
        <DialogTitle>{item ? `Edit ${label}` : `Add ${label}`}</DialogTitle>
        <DialogDescription>
          {item
            ? `Its ${kind === "area" ? "customers keep" : "areas and customers stay"} where they are.`
            : ADD_DESCRIPTIONS[kind]}
        </DialogDescription>
      </DialogHeader>

      <FieldGroup>
        <form.AppField name="name">
          {(field) => (
            <field.TextField
              id={`${idPrefix}-name`}
              label="Name"
              maxLength={100}
              {...NO_AUTOFILL}
              serverErrors={server.errors?.name}
            />
          )}
        </form.AppField>

        {kind !== "area" && (
          <form.AppField name="code">
            {(field) => (
              <field.TextField
                id={`${idPrefix}-code`}
                label="Code"
                description="Letters and digits, split by single hyphens"
                maxLength={20}
                placeholder={CODE_PLACEHOLDERS[kind]}
                {...NO_AUTOFILL}
                serverErrors={server.errors?.code}
                className="uppercase placeholder:normal-case"
              />
            )}
          </form.AppField>
        )}
      </FieldGroup>

      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" disabled={server.pending}>
          {server.pending ? "Saving…" : item ? "Save" : `Add ${label}`}
        </Button>
      </DialogFooter>
    </form>
  )
}

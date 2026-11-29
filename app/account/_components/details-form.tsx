"use client"

import { blurThenChange, submitWith, useAppForm } from "@/components/form/app-form"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { useServerSubmit } from "@/hooks/use-server-submit"
import { NO_AUTOFILL } from "@/lib/form"

import { updateDetailsAction } from "../_actions/account-actions"
import { detailsSchema } from "../_schemas/account-schema"

export function DetailsForm({ name, phone }: { name: string; phone: string | null }) {
  // Shows the details as saved, e.g. the phone without its spaces or +88
  const server = useServerSubmit(updateDetailsAction, (state) =>
    form.reset({ name: state.values?.name ?? "", phone: state.values?.phone ?? "" }),
  )

  const form = useAppForm({
    defaultValues: { name, phone: phone ?? "" },
    validationLogic: blurThenChange,
    validators: { onDynamic: detailsSchema },
    listeners: { onChange: ({ fieldApi }) => server.clearError(fieldApi.name) },
    onSubmit: ({ value }) => server.submit(value),
  })

  return (
    <form noValidate onSubmit={submitWith(form)}>
      <FieldGroup>
        <form.AppField name="name">
          {(field) => (
            <field.TextField label="Name" {...NO_AUTOFILL} serverErrors={server.errors?.name} />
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

        {/* Right under the fields, with no line between: a form's button belongs to its fields */}
        <div className="flex justify-center">
          <Button type="submit" size="sm" disabled={server.pending} className="text-sm">
            {server.pending ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}

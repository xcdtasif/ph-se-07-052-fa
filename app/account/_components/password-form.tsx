"use client"

import Link from "next/link"

import { blurThenChange, submitWith, useAppForm } from "@/components/form/app-form"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { useServerSubmit } from "@/hooks/use-server-submit"

import { changePasswordAction } from "../_actions/account-actions"
import { changePasswordSchema } from "../_schemas/account-schema"

/*
A user who signed up with Google has no password yet, so they set one through the reset flow,
with their email filled in
*/
export function PasswordForm({ email }: { email: string }) {
  // Clears both fields once the password is changed
  const server = useServerSubmit(changePasswordAction, () => form.reset())

  const form = useAppForm({
    defaultValues: { currentPassword: "", newPassword: "" },
    validationLogic: blurThenChange,
    validators: { onDynamic: changePasswordSchema },
    listeners: { onChange: ({ fieldApi }) => server.clearError(fieldApi.name) },
    onSubmit: ({ value }) => server.submit(value),
  })

  return (
    <form noValidate onSubmit={submitWith(form)}>
      <FieldGroup>
        <form.AppField name="currentPassword">
          {(field) => (
            <field.TextField
              label="Current password"
              type="password"
              autoComplete="current-password"
              serverErrors={server.errors?.currentPassword}
            />
          )}
        </form.AppField>

        <form.AppField name="newPassword">
          {(field) => (
            <field.TextField
              label="New password"
              type="password"
              autoComplete="new-password"
              serverErrors={server.errors?.newPassword}
            />
          )}
        </form.AppField>

        {/* Right under the fields, with no line between: a form's button belongs to its fields */}
        <div className="flex justify-center">
          <Button type="submit" size="sm" disabled={server.pending} className="text-sm">
            {server.pending ? "Changing…" : "Change password"}
          </Button>
        </div>

        <p className="text-muted-foreground text-center text-sm">
          Signed up with Google, or forgot it?
          <br />
          <Link
            href={`/forgot-password?email=${encodeURIComponent(email)}`}
            className="text-foreground link-underline"
          >
            Set a new password
          </Link>
        </p>
      </FieldGroup>
    </form>
  )
}

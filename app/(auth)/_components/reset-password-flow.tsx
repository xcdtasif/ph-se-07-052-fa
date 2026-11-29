"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

import { blurThenChange, submitWith, useAppForm } from "@/components/form/app-form"
import { BotCheckField, useBotCheck, withBotCheckReset } from "@/components/shared/bot-check"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { useServerSubmit } from "@/hooks/use-server-submit"

import { forgotPasswordAction, resetPasswordAction } from "../_actions/auth-actions"
import { forgotPasswordSchema, resetPasswordSchema } from "../_schemas/auth-schemas"

// The schemas the actions check, minus what the form fills in itself: the bot check's token, and
// the email the code was sent to
const emailSchema = forgotPasswordSchema.omit({ turnstileToken: true })
const newPasswordSchema = resetPasswordSchema.omit({ email: true })

/*
Two steps, like signing up: the email, which sends a code, then the code and the new password.
It also sets the first password of an account made with Google
*/
export function ResetPasswordFlow({ email }: { email?: string }) {
  const [sentTo, setSentTo] = useState<string | null>(null)

  return sentTo ? (
    <ResetPasswordForm email={sentTo} onBack={() => setSentTo(null)} />
  ) : (
    <ForgotPasswordForm email={email} onCodeSent={setSentTo} />
  )
}

function ForgotPasswordForm({
  email,
  onCodeSent,
}: {
  email?: string
  onCodeSent: (email: string) => void
}) {
  const botCheck = useBotCheck()
  const server = useServerSubmit(withBotCheckReset(forgotPasswordAction, botCheck.reset), (state) =>
    onCodeSent(state.values?.email ?? ""),
  )

  const form = useAppForm({
    defaultValues: { email: email ?? "" },
    validationLogic: blurThenChange,
    validators: { onDynamic: emailSchema },
    listeners: { onChange: ({ fieldApi }) => server.clearError(fieldApi.name) },
    onSubmit: ({ value }) => server.submit({ ...value, turnstileToken: botCheck.token }),
  })

  return (
    <form noValidate onSubmit={submitWith(form)}>
      <FieldGroup>
        <form.AppField name="email">
          {(field) => (
            <field.TextField
              label="Email"
              type="email"
              // The account's name to a password manager, so it fills and saves the email here
              autoComplete="username"
              serverErrors={server.errors?.email}
            />
          )}
        </form.AppField>

        <BotCheckField botCheck={botCheck} errors={server.errors?.turnstileToken} />

        <Button type="submit" disabled={server.pending || !botCheck.token}>
          {server.pending
            ? "Sending code…"
            : botCheck.token
              ? "Send code"
              : "Checking if you're human…"}
        </Button>
      </FieldGroup>
    </form>
  )
}

function ResetPasswordForm({ email, onBack }: { email: string; onBack: () => void }) {
  const router = useRouter()
  // Every session ends with the reset, so the next stop is logging in with the new password
  const server = useServerSubmit(resetPasswordAction, () => router.push("/login"))

  const form = useAppForm({
    defaultValues: { otp: "", newPassword: "" },
    validationLogic: blurThenChange,
    validators: { onDynamic: newPasswordSchema },
    listeners: { onChange: ({ fieldApi }) => server.clearError(fieldApi.name) },
    onSubmit: ({ value }) => server.submit({ ...value, email }),
  })

  return (
    <form noValidate onSubmit={submitWith(form)}>
      <FieldGroup>
        <form.AppField name="otp">
          {(field) => (
            <field.TextField
              label="Reset code"
              description={`6-digit code sent to ${email}, if it has an account`}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              serverErrors={server.errors?.otp}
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

        {/* Stacked buttons sit as close as the demo account buttons */}
        <div className="flex flex-col gap-3">
          <Button type="submit" disabled={server.pending}>
            {server.pending ? "Saving…" : "Set password"}
          </Button>
          <Button type="button" variant="outline" onClick={onBack}>
            Use another email or send a new code
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}

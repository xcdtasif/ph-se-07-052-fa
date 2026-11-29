"use client"

import { useState } from "react"

import { blurThenChange, submitWith, useAppForm } from "@/components/form/app-form"
import { BotCheckField, useBotCheck, withBotCheckReset } from "@/components/shared/bot-check"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { useServerSubmit } from "@/hooks/use-server-submit"
import { PASSWORD_MANAGER_IGNORE } from "@/lib/form"

import { signupAction, verifyEmailAction } from "../_actions/auth-actions"
import { signupSchema, verifyEmailSchema } from "../_schemas/auth-schemas"
import { GoogleLoginButton } from "./google-login"
import { useAfterLogin } from "./use-after-login"

// The schemas the actions check, minus what the form fills in itself: the bot check's token, and
// the email the code was sent to
const signupFieldsSchema = signupSchema.omit({ turnstileToken: true })
const otpSchema = verifyEmailSchema.pick({ otp: true })

/*
Signing up takes two steps: the details, which email a code, then the code, which creates the
account and logs in. No account exists until the code is entered (within 10 minutes). Google
skips both: it creates the account on the first sign-in
*/
export function SignupFlow() {
  const [email, setEmail] = useState<string | null>(null)

  return email ? (
    <VerifyEmailForm email={email} onBack={() => setEmail(null)} />
  ) : (
    <div className="flex flex-col gap-6">
      <SignupForm onCodeSent={setEmail} />
      <GoogleLoginButton />
    </div>
  )
}

function SignupForm({ onCodeSent }: { onCodeSent: (email: string) => void }) {
  const botCheck = useBotCheck()
  const server = useServerSubmit(withBotCheckReset(signupAction, botCheck.reset), (state) =>
    onCodeSent(state.values?.email ?? ""),
  )

  const form = useAppForm({
    defaultValues: { name: "", email: "", password: "" },
    validationLogic: blurThenChange,
    validators: { onDynamic: signupFieldsSchema },
    listeners: { onChange: ({ fieldApi }) => server.clearError(fieldApi.name) },
    onSubmit: ({ value }) => server.submit({ ...value, turnstileToken: botCheck.token }),
  })

  return (
    <form noValidate onSubmit={submitWith(form)}>
      <FieldGroup>
        <form.AppField name="name">
          {(field) => (
            <field.TextField
              label="Name"
              autoComplete="name"
              // Password managers put the login's email in the first text field they find; the
              // browser can still offer the person's name
              {...PASSWORD_MANAGER_IGNORE}
              serverErrors={server.errors?.name}
            />
          )}
        </form.AppField>

        <form.AppField name="email">
          {(field) => (
            <field.TextField
              label="Email"
              type="email"
              // The account's name to a password manager, so it fills the email here, not into Name
              autoComplete="username"
              serverErrors={server.errors?.email}
            />
          )}
        </form.AppField>

        <form.AppField name="password">
          {(field) => (
            <field.TextField
              label="Password"
              type="password"
              autoComplete="new-password"
              serverErrors={server.errors?.password}
            />
          )}
        </form.AppField>

        <BotCheckField botCheck={botCheck} errors={server.errors?.turnstileToken} />

        <Button type="submit" disabled={server.pending || !botCheck.token}>
          {server.pending
            ? "Sending code…"
            : botCheck.token
              ? "Sign up"
              : "Checking if you're human…"}
        </Button>
      </FieldGroup>
    </form>
  )
}

function VerifyEmailForm({ email, onBack }: { email: string; onBack: () => void }) {
  const server = useServerSubmit(verifyEmailAction, useAfterLogin())

  const form = useAppForm({
    defaultValues: { otp: "" },
    validationLogic: blurThenChange,
    validators: { onDynamic: otpSchema },
    listeners: { onChange: ({ fieldApi }) => server.clearError(fieldApi.name) },
    onSubmit: ({ value }) => server.submit({ ...value, email }),
  })

  return (
    <form noValidate onSubmit={submitWith(form)}>
      <FieldGroup>
        <form.AppField name="otp">
          {(field) => (
            <field.TextField
              label="Verification code"
              description={`6-digit code sent to ${email}`}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              serverErrors={server.errors?.otp}
            />
          )}
        </form.AppField>

        {/* Stacked buttons sit as close as the demo account buttons */}
        <div className="flex flex-col gap-3">
          <Button type="submit" disabled={server.pending}>
            {server.pending ? "Verifying…" : "Verify and create account"}
          </Button>
          <Button type="button" variant="outline" onClick={onBack}>
            Use another email or send a new code
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}

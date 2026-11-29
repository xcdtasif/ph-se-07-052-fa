"use client"

import Link from "next/link"
import type { ReactNode } from "react"

import { blurThenChange, submitWith, useAppForm } from "@/components/form/app-form"
import { BotCheckField, withBotCheckReset } from "@/components/shared/bot-check"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { useServerSubmit } from "@/hooks/use-server-submit"

import { loginAction } from "../_actions/auth-actions"
import { loginSchema } from "../_schemas/auth-schemas"
import { useAfterLogin } from "./use-after-login"

type LoginFormProps = {
  // The shared bot check's widget, current token and reset
  botCheck: { widget: ReactNode; token: string; visible: boolean; reset: () => void }
}

// The schema the action checks, minus the bot check's token, which the widget fills in
const fieldsSchema = loginSchema.omit({ turnstileToken: true })

export function LoginForm({ botCheck }: LoginFormProps) {
  const server = useServerSubmit(withBotCheckReset(loginAction, botCheck.reset), useAfterLogin())

  const form = useAppForm({
    defaultValues: { email: "", password: "" },
    validationLogic: blurThenChange,
    validators: { onDynamic: fieldsSchema },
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

        <form.AppField name="password">
          {(field) => (
            <field.TextField
              label="Password"
              labelAside={
                <Link
                  href="/forgot-password"
                  className="text-muted-foreground hover:text-foreground text-sm"
                >
                  Forgot password?
                </Link>
              }
              type="password"
              autoComplete="current-password"
              serverErrors={server.errors?.password}
            />
          )}
        </form.AppField>

        <BotCheckField botCheck={botCheck} errors={server.errors?.turnstileToken} />

        <Button type="submit" disabled={server.pending || !botCheck.token}>
          {server.pending ? "Logging in…" : botCheck.token ? "Log in" : "Checking if you're human…"}
        </Button>
      </FieldGroup>
    </form>
  )
}

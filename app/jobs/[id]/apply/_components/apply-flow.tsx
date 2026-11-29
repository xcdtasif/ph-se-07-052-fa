"use client"

import { useStore } from "@tanstack/react-form"
import { useState } from "react"

import { blurThenChange, submitWith, useAppForm } from "@/components/form/app-form"
import { BotCheckField, useBotCheck, withBotCheckReset } from "@/components/shared/bot-check"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useServerSubmit } from "@/hooks/use-server-submit"
import { NO_AUTOFILL } from "@/lib/form"
import { formatBdt } from "@/lib/format"
import { postFormWithProgress } from "@/lib/upload"
import { cn } from "@/lib/utils"

import { sendApplyCodeAction, verifyApplyCodeAction } from "../_actions/apply-actions"
import {
  applyCodeSchema,
  applySchema,
  verifyApplyCodeSchema,
  type ApplyField,
} from "../_schemas/apply-schemas"
import { CvPreview } from "./cv-preview"

// The schemas the actions check, minus what the form fills in itself: the bot check's token, and
// the email the code was sent to
const emailSchema = applyCodeSchema.omit({ turnstileToken: true })
const codeSchema = verifyApplyCodeSchema.pick({ otp: true })

type Posting = { id: string; applicationFee: number }

// The logged-in user's details; they skip confirming their email
type Account = { name: string; email: string; phone: string | null }

/*
A visitor confirms their email first (Email, then Code) and then fills in the details; a
logged-in user starts at the details with their account's email. The confirmation lasts an hour,
so an expired one sends the visitor back to step 1
*/
export function ApplyFlow({ posting, account }: { posting: Posting; account: Account | null }) {
  const [confirmed, setConfirmed] = useState<{ email: string; token: string } | null>(null)
  const [codeSentTo, setCodeSentTo] = useState<string | null>(null)

  const restart = () => {
    setConfirmed(null)
    setCodeSentTo(null)
  }

  if (account) {
    return (
      <StepCard title="Your details" description="We'll use your account's email.">
        <DetailsForm posting={posting} email={account.email} account={account} />
      </StepCard>
    )
  }

  if (confirmed) {
    return (
      <StepCard step={3} title="Your details" description="Then pay the fee to submit them.">
        <DetailsForm
          posting={posting}
          email={confirmed.email}
          applicationToken={confirmed.token}
          onExpired={restart}
        />
      </StepCard>
    )
  }

  if (codeSentTo) {
    return (
      <StepCard
        step={2}
        title="Enter the code"
        description={`We sent a 6-digit code to ${codeSentTo}.`}
      >
        <CodeForm
          jobPostingId={posting.id}
          email={codeSentTo}
          onConfirmed={(token) => setConfirmed({ email: codeSentTo, token })}
          onBack={() => setCodeSentTo(null)}
        />
      </StepCard>
    )
  }

  return (
    <StepCard
      step={1}
      title="Confirm your email"
      description="We'll send its status link there. Already applied? We'll send the link again."
    >
      <EmailForm jobPostingId={posting.id} onCodeSent={setCodeSentTo} />
    </StepCard>
  )
}

function StepCard({
  step,
  title,
  description,
  children,
}: {
  // A visitor's step of three; a logged-in user has only the one
  step?: number
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <Card>
      <CardHeader>
        {step && (
          <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
            Step {step} of 3
          </p>
        )}
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

function EmailForm({
  jobPostingId,
  onCodeSent,
}: {
  jobPostingId: string
  onCodeSent: (email: string) => void
}) {
  const botCheck = useBotCheck()
  const server = useServerSubmit(
    withBotCheckReset((formData) => sendApplyCodeAction(jobPostingId, formData), botCheck.reset),
    (state) => onCodeSent(state.values?.email ?? ""),
  )

  const form = useAppForm({
    defaultValues: { email: "" },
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
              autoComplete="email"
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

function CodeForm({
  jobPostingId,
  email,
  onConfirmed,
  onBack,
}: {
  jobPostingId: string
  email: string
  onConfirmed: (token: string) => void
  onBack: () => void
}) {
  const server = useServerSubmit(
    (formData) => verifyApplyCodeAction(jobPostingId, formData),
    (state) => onConfirmed(state.values?.applicationToken ?? ""),
  )

  const form = useAppForm({
    defaultValues: { otp: "" },
    validationLogic: blurThenChange,
    validators: { onDynamic: codeSchema },
    listeners: { onChange: ({ fieldApi }) => server.clearError(fieldApi.name) },
    onSubmit: ({ value }) => server.submit({ ...value, email }),
  })

  return (
    <form noValidate onSubmit={submitWith(form)}>
      <FieldGroup>
        <form.AppField name="otp">
          {(field) => (
            <field.TextField
              label="Code"
              description="It works for 10 minutes."
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              serverErrors={server.errors?.otp}
            />
          )}
        </form.AppField>

        {/* Stacked buttons sit as close as on the reset password page */}
        <div className="flex flex-col gap-3">
          <Button type="submit" disabled={server.pending}>
            {server.pending ? "Checking…" : "Continue"}
          </Button>
          <Button type="button" variant="outline" onClick={onBack}>
            Use another email or send a new code
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}

function DetailsForm({
  posting,
  email,
  account,
  applicationToken,
  onExpired,
}: {
  posting: Posting
  email: string
  account?: Account
  applicationToken?: string
  onExpired?: () => void
}) {
  /*
  How far the upload has got (0 to 1) while it's sent, null otherwise. Once it's all sent the
  server still stores the CV and opens the checkout, which the browser can't measure, so the bar
  says so instead
  */
  const [sent, setSent] = useState<number | null>(null)
  const [leaving, setLeaving] = useState(false)
  // Saved, so on to paying; the button stays disabled while the checkout loads
  const server = useServerSubmit(
    (formData) => {
      setSent(0)

      return postFormWithProgress<ApplyField>(
        `/jobs/${encodeURIComponent(posting.id)}/apply/submit`,
        formData,
        setSent,
      ).finally(() => setSent(null))
    },
    ({ redirectTo }) => {
      setLeaving(true)
      window.location.assign(redirectTo ?? "/dashboard/applications")
    },
  )
  const busy = server.pending || leaving

  const form = useAppForm({
    defaultValues: {
      name: account?.name ?? "",
      phone: account?.phone ?? "",
      cv: null as File | null,
    },
    validationLogic: blurThenChange,
    validators: { onDynamic: applySchema },
    listeners: { onChange: ({ fieldApi }) => server.clearError(fieldApi.name) },
    onSubmit: ({ value }) => server.submit({ ...value, applicationToken }),
  })

  const submitted = useStore(form.store, (state) => state.submissionAttempts > 0)

  return (
    <form noValidate onSubmit={submitWith(form)} className="flex flex-col gap-4">
      <FieldGroup>
        <form.AppField name="name">
          {(field) => (
            <field.TextField label="Name" {...NO_AUTOFILL} serverErrors={server.errors?.name} />
          )}
        </form.AppField>

        {/* Confirmed already, so it can't change here */}
        <Field>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input id="email" value={email} readOnly disabled />
        </Field>

        <form.AppField name="phone">
          {(field) => (
            <field.TextField
              label="Phone"
              type="tel"
              {...NO_AUTOFILL}
              placeholder="01712345678"
              serverErrors={server.errors?.phone}
            />
          )}
        </form.AppField>

        {/* A file, so built here; picking one counts as leaving the field */}
        <form.Field name="cv">
          {(field) => {
            const errors = [
              ...(submitted || field.state.meta.isBlurred ? field.state.meta.errors : []),
              ...(server.errors?.cv ?? []).map((message) => ({ message })),
            ] as { message?: string }[]
            const invalid = errors.length > 0
            const fileName = field.state.value?.name

            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor="cv">CV</FieldLabel>
                <FieldDescription>Max 2 MB, PDF</FieldDescription>
                {/*
                The native picker can't be relabelled, so it's hidden (still focusable and announced
                by the label above) and this box, styled like the inputs, shows its file
                */}
                <input
                  id="cv"
                  name="cv"
                  type="file"
                  accept="application/pdf"
                  {...NO_AUTOFILL}
                  aria-invalid={invalid}
                  onChange={(event) => {
                    field.handleChange(event.target.files?.[0] ?? null)
                    field.handleBlur()
                  }}
                  className="peer sr-only"
                />
                <label
                  htmlFor="cv"
                  aria-hidden="true"
                  data-invalid={invalid || undefined}
                  className={cn(
                    "border-input bg-foreground/4 dark:bg-input/30 flex h-8 w-full cursor-pointer items-center rounded-lg border px-2.5 text-sm transition-colors",
                    "peer-focus-visible:border-ring peer-focus-visible:ring-ring/50 peer-focus-visible:ring-3",
                    "data-invalid:border-destructive data-invalid:ring-destructive/20 dark:data-invalid:border-destructive/50 dark:data-invalid:ring-destructive/40 data-invalid:ring-3",
                  )}
                >
                  {/* The chosen file's name shows in its preview below */}
                  <span className={cn("truncate", !fileName && "text-muted-foreground")}>
                    {fileName ? "Choose another PDF" : "Choose a PDF"}
                  </span>
                </label>
                {field.state.value?.type === "application/pdf" && (
                  <CvPreview file={field.state.value} />
                )}
                <FieldError errors={invalid ? errors : undefined} />
              </Field>
            )
          }}
        </form.Field>

        {/* The hour since the code ran out: confirm the email again */}
        {server.errors?.applicationToken && (
          <Field data-invalid>
            <FieldError errors={server.errors.applicationToken.map((message) => ({ message }))} />
            <Button type="button" variant="outline" onClick={onExpired}>
              Confirm your email again
            </Button>
          </Field>
        )}

        {sent !== null && <UploadProgress sent={sent} />}

        <Button type="submit" disabled={busy}>
          {busy ? "Applying…" : `Apply and pay ${formatBdt(posting.applicationFee)}`}
        </Button>
      </FieldGroup>
    </form>
  )
}

/*
The CV's upload while it's sent, then the wait while it's stored and the checkout opens. Screen
readers hear the label change, not every percent
*/
function UploadProgress({ sent }: { sent: number }) {
  const percent = Math.round(sent * 100)
  const saving = percent === 100

  return (
    <div className="flex flex-col gap-2">
      <p className="text-muted-foreground flex justify-between text-sm" aria-live="polite">
        <span>{saving ? "Saving your application…" : "Uploading CV…"}</span>
        {!saving && (
          <span className="tabular-nums" aria-hidden="true">
            {percent}%
          </span>
        )}
      </p>
      <div
        role="progressbar"
        aria-label="CV upload"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="bg-muted h-1.5 overflow-hidden rounded-full"
      >
        <div
          className={cn("bg-primary h-full transition-[width]", saving && "animate-pulse")}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  )
}

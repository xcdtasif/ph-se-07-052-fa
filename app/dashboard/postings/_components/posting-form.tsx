"use client"

import { useStore } from "@tanstack/react-form"
import Link from "next/link"
import { useRouter } from "next/navigation"

import { blurThenChange, RowErrors, submitWith, useAppForm } from "@/components/form/app-form"
import { Button, buttonVariants } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { useServerSubmit } from "@/hooks/use-server-submit"
import { NO_AUTOFILL } from "@/lib/form"
import { ROLE_LABELS } from "@/lib/roles"
import type { JobPosting, Zone } from "@/lib/types"

import { savePostingAction } from "../_actions/posting-actions"
import { postingSchema } from "../_schemas/posting-schema"

const ROLE_OPTIONS = (["TECHNICIAN", "ZONE_MANAGER"] as const).map((role) => ({
  label: ROLE_LABELS[role],
  value: role,
}))

const STATUS_OPTIONS = [
  { label: "Open", value: "OPEN" },
  { label: "Closed", value: "CLOSED" },
]

/*
A new posting (no `posting`) or an edit. Role and zone are set once, at posting; a Zone Manager
posting has one vacancy, as a zone has one Zone Manager. A failed save keeps what was typed
*/
export function PostingForm({ zones, posting }: { zones: Zone[]; posting?: JobPosting }) {
  const router = useRouter()
  const server = useServerSubmit(
    (formData) => savePostingAction(posting ?? null, formData),
    () => router.push("/dashboard/postings"),
  )

  const form = useAppForm({
    defaultValues: {
      title: posting?.title ?? "",
      description: posting?.description ?? "",
      vacancies: String(posting?.vacancies ?? 1),
      applicationFee: posting ? String(posting.applicationFee) : "",
      deadline: posting?.deadline ?? "",
      role: posting?.role ?? "",
      zoneId: posting?.zone.id ?? "",
      status: String(posting?.status ?? "OPEN"),
    },
    validationLogic: blurThenChange,
    validators: { onDynamic: postingSchema },
    listeners: { onChange: ({ fieldApi }) => server.clearError(fieldApi.name) },
    onSubmit: ({ value }) => server.submit(value),
  })

  const singleVacancy = useStore(form.store, (state) => state.values.role === "ZONE_MANAGER")
  const zoneOptions = zones.map((zone) => ({ label: zone.name, value: zone.id }))

  return (
    <form
      noValidate
      onSubmit={submitWith(form)}
      className="bg-card flex flex-col gap-4 rounded-xl border p-4"
    >
      <FieldGroup>
        <form.AppField name="title">
          {(field) => (
            <field.TextField
              id="posting-title"
              label="Title"
              maxLength={120}
              placeholder="Line Technician, Mirpur"
              {...NO_AUTOFILL}
              serverErrors={server.errors?.title}
            />
          )}
        </form.AppField>

        <form.AppField name="description">
          {(field) => (
            <field.TextareaField
              id="posting-description"
              label="Description"
              maxLength={5000}
              rows={6}
              {...NO_AUTOFILL}
              serverErrors={server.errors?.description}
            />
          )}
        </form.AppField>

        {/* Side by side from sm, so their errors share one row under them there */}
        <div className="flex flex-col gap-2">
          <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            {/* A Zone Manager posting has one vacancy, so choosing that role sets it */}
            <form.AppField
              name="role"
              listeners={{
                onChange: ({ value }) =>
                  value === "ZONE_MANAGER" && form.setFieldValue("vacancies", "1"),
              }}
            >
              {(field) => (
                <field.SelectField
                  id="posting-role"
                  label="Role"
                  placeholder="Choose a role"
                  options={ROLE_OPTIONS}
                  disabled={Boolean(posting)}

                  errorsInRow="sm"
                  serverErrors={server.errors?.role}
                />
              )}
            </form.AppField>

            <form.AppField name="zoneId">
              {(field) => (
                <field.SelectField
                  id="posting-zoneId"
                  label="Zone"
                  placeholder="Choose a zone"
                  options={zoneOptions}
                  disabled={Boolean(posting)}

                  errorsInRow="sm"
                  serverErrors={server.errors?.zoneId}
                />
              )}
            </form.AppField>
          </div>
          <RowErrors
            form={form}
            from="sm"
            fields={[
              { name: "role", serverErrors: server.errors?.role },
              { name: "zoneId", serverErrors: server.errors?.zoneId },
            ]}
          />
        </div>

        {/* Two to a row from sm, so their errors share one row under them there */}
        <div className="flex flex-col gap-2">
          <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            <form.AppField name="vacancies">
              {(field) => (
                <field.TextField
                  id="posting-vacancies"
                  label="Vacancies"
                  inputMode="numeric"
                  maxLength={2}
                  {...NO_AUTOFILL}
                  readOnly={singleVacancy}
                  className="tabular-nums"

                  errorsInRow="sm"
                  serverErrors={server.errors?.vacancies}
                />
              )}
            </form.AppField>

            <form.AppField name="applicationFee">
              {(field) => (
                <field.TextField
                  id="posting-fee"
                  label="Application fee (BDT)"
                  inputMode="numeric"
                  maxLength={5}
                  {...NO_AUTOFILL}
                  className="tabular-nums"

                  errorsInRow="sm"
                  serverErrors={server.errors?.applicationFee}
                />
              )}
            </form.AppField>
          </div>
          <RowErrors
            form={form}
            from="sm"
            fields={[
              { name: "vacancies", serverErrors: server.errors?.vacancies },
              { name: "applicationFee", serverErrors: server.errors?.applicationFee },
            ]}
          />
        </div>

        {/* The last day, and beside it the status when editing (a new posting opens) */}
        <div className="flex flex-col gap-2">
          <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            <form.AppField name="deadline">
              {(field) => (
                <field.DateField
                  id="posting-deadline"
                  label="Last day to apply"

                  errorsInRow="sm"
                  serverErrors={server.errors?.deadline}
                />
              )}
            </form.AppField>
            {posting && (
              <form.AppField name="status">
                {(field) => (
                  <field.SelectField
                    id="posting-status"
                    label="Status"
                    placeholder="Choose a status"
                    options={STATUS_OPTIONS}
                    errorsInRow="sm"
                    serverErrors={server.errors?.status}
                  />
                )}
              </form.AppField>
            )}
          </div>
          <RowErrors
            form={form}
            from="sm"
            fields={[
              { name: "deadline", serverErrors: server.errors?.deadline },
              ...(posting
                ? [{ name: "status" as const, serverErrors: server.errors?.status }]
                : []),
            ]}
          />
        </div>
      </FieldGroup>

      {/* Right under the fields, with no line between, 1.5rem below like the gap between rows */}
      <div className="flex justify-center gap-3 pt-2">
        <Link href="/dashboard/postings" className={buttonVariants({ variant: "outline" })}>
          Cancel
        </Link>
        <Button type="submit" disabled={server.pending}>
          {server.pending ? "Saving…" : posting ? "Save" : "Post job"}
        </Button>
      </div>
    </form>
  )
}

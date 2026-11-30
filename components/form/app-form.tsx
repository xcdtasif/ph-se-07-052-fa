"use client"

import {
  type AnyFormApi,
  createFormHook,
  createFormHookContexts,
  revalidateLogic,
  useStore,
} from "@tanstack/react-form"
import { useState, type ComponentProps, type FormEvent, type ReactNode } from "react"

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { DateInput, isWhole, NO_SUCH_DATE, TimeInput } from "@/components/ui/segmented-input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

const { fieldContext, formContext, useFieldContext } = createFormHookContexts()

/*
A field's errors show once the user has left it or tried to submit, so nothing turns red while
they're still typing their first go. The form's own Zod check comes first; `serverErrors` are the
ones its server action sent back, until the field is edited
*/
type FieldErrors = { message?: string }[]

const shownErrorsOf = (
  meta: { errors: unknown[]; isBlurred: boolean } | undefined,
  submitted: boolean,
  serverErrors?: string[],
) => {
  const errors = [
    ...(meta && (submitted || meta.isBlurred) ? meta.errors : []),
    ...(serverErrors ?? []).map((message) => ({ message })),
  ] as FieldErrors

  return errors.length > 0 ? errors : undefined
}

const useShownErrors = (serverErrors?: string[]) => {
  const field = useFieldContext<unknown>()
  const submitted = useStore(field.form.store, (state) => state.submissionAttempts > 0)

  return shownErrorsOf(field.state.meta, submitted, serverErrors)
}

/*
Edits a field's value. Before the first submit the form checks a field when it's left
(blurThenChange), so one holding an error is checked again on each edit too: a shown error goes as
soon as it's fixed, not when the field is next left. That includes an error not shown yet: leaving
one field checks the whole form, which gives an untouched field its error, and pressing Enter in
it once filled would otherwise submit against that stale error
*/
const useChange = <Value,>() => {
  const field = useFieldContext<Value>()

  return (value: Value) => {
    field.handleChange(value)

    if (field.state.meta.errors.length > 0) {
      void field.validate("blur")
    }
  }
}

/*
Fields side by side show their errors once, in a row under them all (RowErrors), not each under
its own: "always" for fields that never stack, "sm" for ones side by side from sm that stack, each
with its own error, on a phone
*/
type ErrorsInRow = "always" | "sm"

/*
The errors of fields side by side, in one row under them (each field has `errorsInRow`), shown
on the same terms as a field's own: once it's been left or the form submitted. A message two
fields share shows once
*/
export function RowErrors({
  form,
  fields,
  from,
}: {
  form: Pick<AnyFormApi, "store">
  fields: { name: string; serverErrors?: string[] }[]
  // "sm" when the fields stack on a phone, where each shows its own
  from?: "sm"
}) {
  const submitted = useStore(form.store, (state) => state.submissionAttempts > 0)
  const metas = useStore(form.store, (state) => state.fieldMeta)
  const errors = fields
    .flatMap(({ name, serverErrors }) => shownErrorsOf(metas[name], submitted, serverErrors) ?? [])
    .filter(
      (error, index, all) => all.findIndex(({ message }) => message === error.message) === index,
    )

  return <FieldError errors={errors} className={cn(from === "sm" && "hidden sm:block")} />
}

type FieldFrameProps = {
  // The control's id; the field's name unless a page shows the form more than once
  id: string
  label: string
  labelAside?: ReactNode
  description?: ReactNode
  errors?: { message?: string }[]
  errorsInRow?: ErrorsInRow
  children: ReactNode
}

// The label, description and errors around a field's control
function FieldFrame({
  id,
  label,
  labelAside,
  description,
  errors,
  errorsInRow,
  children,
}: FieldFrameProps) {
  const labelElement = <FieldLabel htmlFor={id}>{label}</FieldLabel>

  return (
    <Field data-invalid={Boolean(errors)}>
      {labelAside ? (
        <div className="flex items-center justify-between gap-4">
          {labelElement}
          {labelAside}
        </div>
      ) : (
        labelElement
      )}
      {description && <FieldDescription>{description}</FieldDescription>}
      {children}
      {errorsInRow !== "always" && (
        <FieldError errors={errors} className={cn(errorsInRow === "sm" && "sm:hidden")} />
      )}
    </Field>
  )
}

type FrameProps = Omit<FieldFrameProps, "id" | "errors" | "children"> & {
  id?: string
  serverErrors?: string[]
}

type ControlProps<Props> = Omit<
  Props,
  "id" | "name" | "value" | "onChange" | "onBlur" | "aria-invalid"
>

// One labelled text input bound to its TanStack field
function TextField({
  id,
  label,
  labelAside,
  description,
  serverErrors,
  errorsInRow,
  ...props
}: FrameProps & ControlProps<ComponentProps<typeof Input>>) {
  const field = useFieldContext<string>()
  const change = useChange<string>()
  const errors = useShownErrors(serverErrors)
  const controlId = id ?? field.name

  return (
    <FieldFrame {...{ id: controlId, label, labelAside, description, errors, errorsInRow }}>
      <Input
        {...props}
        id={controlId}
        name={field.name}
        value={field.state.value}
        onChange={(event) => change(event.target.value)}
        onBlur={field.handleBlur}
        aria-invalid={Boolean(errors)}
      />
    </FieldFrame>
  )
}

// A labelled textarea, like TextField
function TextareaField({
  id,
  label,
  labelAside,
  description,
  serverErrors,
  errorsInRow,
  ...props
}: FrameProps & ControlProps<ComponentProps<typeof Textarea>>) {
  const field = useFieldContext<string>()
  const change = useChange<string>()
  const errors = useShownErrors(serverErrors)
  const controlId = id ?? field.name

  return (
    <FieldFrame {...{ id: controlId, label, labelAside, description, errors, errorsInRow }}>
      <Textarea
        {...props}
        id={controlId}
        name={field.name}
        value={field.state.value}
        onChange={(event) => change(event.target.value)}
        onBlur={field.handleBlur}
        aria-invalid={Boolean(errors)}
      />
    </FieldFrame>
  )
}

/*
A labelled date as day, month and year boxes (DateInput) bound to its field: "2026-11-29", or ""
while the boxes don't make a real date, so the schema's "Pick a day" covers a half-typed one
*/
function DateField({
  id,
  label,
  labelAside,
  description,
  serverErrors,
  errorsInRow,
  centered,
}: FrameProps & { centered?: boolean }) {
  const field = useFieldContext<string>()
  const change = useChange<string>()
  const [impossible, setImpossible] = useState(false)
  const shown = useShownErrors(serverErrors)
  // Whole boxes that make no date (30 February) say so, in place of "Pick a day"
  const errors = impossible && shown ? [{ message: NO_SUCH_DATE }] : shown
  const controlId = id ?? field.name

  return (
    <FieldFrame {...{ id: controlId, label, labelAside, description, errors, errorsInRow }}>
      <DateInput
        id={controlId}
        value={field.state.value}
        onChange={(value, parts) => {
          setImpossible(!value && isWhole(parts))
          change(value)
        }}
        onBlur={field.handleBlur}
        invalid={Boolean(errors)}
        centered={centered}
      />
    </FieldFrame>
  )
}

/*
A labelled 24-hour time as hour and minute boxes (TimeInput), like DateField: "08:30" or "";
`endOfDay` takes "24:00" too
*/
function TimeField({
  id,
  label,
  labelAside,
  description,
  serverErrors,
  errorsInRow,
  centered,
  endOfDay,
}: FrameProps & { centered?: boolean; endOfDay?: boolean }) {
  const field = useFieldContext<string>()
  const change = useChange<string>()
  const errors = useShownErrors(serverErrors)
  const controlId = id ?? field.name

  return (
    <FieldFrame {...{ id: controlId, label, labelAside, description, errors, errorsInRow }}>
      <TimeInput
        id={controlId}
        value={field.state.value}
        onChange={change}
        onBlur={field.handleBlur}
        invalid={Boolean(errors)}
        centered={centered}
        endOfDay={endOfDay}
      />
    </FieldFrame>
  )
}

export type SelectOption = { value: string; label: string; disabled?: boolean }

/*
A labelled select. The field's value is the chosen option's value, or "" before one is chosen,
so a schema's "Choose a …" message covers both. A choice counts as leaving the field, so it's
checked at once
*/
function SelectField({
  id,
  label,
  labelAside,
  description,
  serverErrors,
  errorsInRow,
  options,
  placeholder,
  disabled,
  centered = false,
}: FrameProps & {
  options: SelectOption[]
  placeholder: string
  disabled?: boolean
  // Centred like a dialog's other fields
  centered?: boolean
}) {
  const field = useFieldContext<string>()
  const errors = useShownErrors(serverErrors)
  const controlId = id ?? field.name

  return (
    <FieldFrame {...{ id: controlId, label, labelAside, description, errors, errorsInRow }}>
      <Select
        id={controlId}
        name={field.name}
        items={options}
        value={field.state.value || null}
        disabled={disabled}
        onValueChange={(value) => {
          field.handleChange(value ?? "")
          field.handleBlur()
        }}
        onOpenChange={(open) => !open && field.handleBlur()}
      >
        <SelectTrigger
          className={cn("w-full", centered && "justify-center")}
          aria-invalid={Boolean(errors)}
        >
          <SelectValue placeholder={placeholder} className={cn(centered && "flex-none")} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FieldFrame>
  )
}

export const { useAppForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { TextField, TextareaField, SelectField, DateField, TimeField },
  formComponents: {},
})

// A <form>'s onSubmit that runs the TanStack form's own submit (its check, then its onSubmit)
export const submitWith =
  (form: { handleSubmit: () => Promise<unknown> }) => (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void form.handleSubmit()
  }

// Checks a field when the user leaves it, then, after the first submit, on every change
export const blurThenChange = revalidateLogic({ mode: "blur", modeAfterSubmission: "change" })

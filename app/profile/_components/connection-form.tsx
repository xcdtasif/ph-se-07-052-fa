"use client"

import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useFormAction } from "@/hooks/use-form-action"
import { NO_AUTOFILL } from "@/lib/form"
import type { Area, User } from "@/lib/types"
import { cn } from "@/lib/utils"

import { saveConnectionAction } from "../_actions/profile-actions"
import type { ConnectionField } from "../_schemas/profile-schema"

const toErrors = (messages?: string[]) => messages?.map((message) => ({ message }))

// The areas under their zones, zones by name; the backend sends areas sorted by name
const byZone = (areas: Area[]) => {
  const zones = new Map<string, Area[]>()

  for (const area of areas) {
    const zone = area.feeder.zone.name
    zones.set(zone, [...(zones.get(zone) ?? []), area])
  }

  return [...zones].sort(([a], [b]) => a.localeCompare(b))
}

type ConnectionFormProps = {
  areas: Area[]
  connection: User["customer"]
}

export function ConnectionForm({ areas, connection }: ConnectionFormProps) {
  const [state, formAction, pending, formProps, clearFieldError] = useFormAction<ConnectionField>(
    (formData) => saveConnectionAction(Boolean(connection), formData),
  )
  const errors = state.fieldErrors

  return (
    <form action={formAction} {...formProps} noValidate>
      <FieldGroup>
        <Field data-invalid={Boolean(errors?.areaId)}>
          <FieldLabel htmlFor="areaId">Area</FieldLabel>
          <select
            id="areaId"
            name="areaId"
            defaultValue={state.values?.areaId ?? connection?.areaId ?? ""}
            onChange={() => clearFieldError("areaId")}
            aria-invalid={Boolean(errors?.areaId)}
            required
            className={cn(
              "border-input dark:bg-input/30 h-8 w-full min-w-0 rounded-lg border bg-transparent px-2 text-sm transition-colors outline-none",
              "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-3",
              "aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 aria-invalid:ring-3",
            )}
          >
            <option value="" disabled>
              Choose your area
            </option>
            {byZone(areas).map(([zone, zoneAreas]) => (
              <optgroup key={zone} label={zone}>
                {zoneAreas.map((area) => (
                  <option key={area.id} value={area.id}>
                    {area.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <FieldError errors={toErrors(errors?.areaId)} />
        </Field>

        <Field data-invalid={Boolean(errors?.meterNumber)}>
          <FieldLabel htmlFor="meterNumber">Meter number (optional)</FieldLabel>
          <Input
            id="meterNumber"
            name="meterNumber"
            inputMode="numeric"
            maxLength={12}
            {...NO_AUTOFILL}
            placeholder="12 digits"
            defaultValue={state.values?.meterNumber ?? connection?.meterNumber ?? ""}
            aria-invalid={Boolean(errors?.meterNumber)}
          />
          <FieldError errors={toErrors(errors?.meterNumber)} />
        </Field>

        <Button type="submit" size="sm" disabled={pending} className="self-center text-sm">
          {pending ? "Saving…" : connection ? "Save changes" : "Add connection"}
        </Button>
      </FieldGroup>
    </form>
  )
}

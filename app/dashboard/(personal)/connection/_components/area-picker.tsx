"use client"

import { useState, type ReactNode } from "react"

import type { SelectOption } from "@/components/form/app-form"
import { Field, FieldLabel } from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { Area } from "@/lib/types"
import { cn } from "@/lib/utils"

type AreaPickerProps = {
  areas: Area[]
  // Clears the form's area, so an area from another zone can't be sent
  onZoneChange: () => void
  // The form's area field, given the chosen zone's areas
  children: (area: { options: SelectOption[]; disabled: boolean; placeholder: string }) => ReactNode
  // Text and values centred, as in the dialogs
  centered?: boolean
}

/*
Two steps: the zone, then an area in it. The zone only narrows the areas, so it isn't part of the
form; the area is the form's `areaId`
*/
export function AreaPicker({ areas, onZoneChange, children, centered }: AreaPickerProps) {
  const zones = [...new Map(areas.map(({ feeder }) => [feeder.zone.id, feeder.zone])).values()]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(({ id, name }) => ({ value: id, label: name }))
  const [zoneId, setZoneId] = useState<string | null>(null)
  const zoneAreas = areas
    .filter(({ feeder }) => feeder.zone.id === zoneId)
    .map(({ id, name }) => ({ value: id, label: name }))

  return (
    <>
      <Field>
        <FieldLabel htmlFor="zoneId">Zone</FieldLabel>
        <Select
          id="zoneId"
          items={zones}
          value={zoneId}
          onValueChange={(next) => {
            setZoneId(next)
            onZoneChange()
          }}
        >
          <SelectTrigger className={cn("w-full", centered && "justify-center")}>
            <SelectValue placeholder="Choose a zone" className={cn(centered && "flex-none")} />
          </SelectTrigger>
          <SelectContent>
            {zones.map((zone) => (
              <SelectItem key={zone.value} value={zone.value}>
                {zone.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      {children({
        options: zoneAreas,
        disabled: !zoneId,
        placeholder: zoneId ? "Choose an area" : "Choose a zone first",
      })}
    </>
  )
}

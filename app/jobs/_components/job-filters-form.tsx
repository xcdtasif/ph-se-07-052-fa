"use client"

import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"

import { useFadeWhilePending } from "@/components/shared/scroll-link"
import { SkeletonText } from "@/components/shared/skeleton-text"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useDebouncedCallback } from "@/hooks/use-debounced-callback"
import { NO_AUTOFILL } from "@/lib/form"
import { ROLE_LABELS } from "@/lib/roles"
import type { Zone } from "@/lib/types"
import { cn } from "@/lib/utils"

import {
  DEFAULT_SORT,
  DEFAULT_STATUS,
  POSTING_ROLES,
  SORT_OPTIONS,
  STATUS_OPTIONS,
  toQueryString,
  type JobFilters,
} from "../_schemas/job-filters"

// The fields as typed; null is "any", which is left out of the URL
type Values = {
  search: string
  zoneId: string | null
  role: string | null
  status: string
  sort: string
}

// Typing waits for a pause this long before applying; picking from a list applies at once
const TYPING_DELAY = 400

const toValues = (filters: JobFilters): Values => ({
  search: filters.search ?? "",
  zoneId: filters.zoneId ?? null,
  role: filters.role ?? null,
  status: filters.status,
  sort: filters.sort,
})

// A change starts from page 1
const toQuery = (values: Values) =>
  toQueryString({
    search: values.search.trim() || undefined,
    zoneId: values.zoneId ?? undefined,
    role: (values.role as JobFilters["role"]) ?? undefined,
    status: values.status,
    sort: values.sort,
    page: 1,
  })

// Bare fields on the page like every list's filters, white like cards, and 2.5rem above the list as theirs
const GRID_CLASS = "mb-4 grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-6"

/*
Filters live in the URL and apply as they change, replacing the URL so Back leaves the page
instead of stepping through each keystroke. The fields are kept in state, not remounted per URL,
so typing keeps focus while results load
*/
export function JobFiltersForm({ zones, filters }: { zones: Zone[]; filters: JobFilters }) {
  const zoneItems = [
    { label: "All zones", value: null },
    ...zones.map((zone) => ({ label: zone.name, value: zone.id })),
  ]
  const roleItems = [
    { label: "All roles", value: null },
    ...POSTING_ROLES.map((role) => ({ label: ROLE_LABELS[role], value: role })),
  ]
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  // The current results stay, faded, while the new ones load
  useFadeWhilePending("results", pending)
  const [values, setValues] = useState(() => toValues(filters))

  /*
  A URL this form didn't produce (Back/Forward, a pagination link) resets the fields to it. The
  form's own URL is skipped, or typing done while it loaded would be undone
  */
  const urlQuery = toQueryString(filters)
  const [seenQuery, setSeenQuery] = useState(urlQuery)
  const [appliedQuery, setAppliedQuery] = useState(urlQuery)

  if (urlQuery !== seenQuery) {
    setSeenQuery(urlQuery)

    if (urlQuery !== appliedQuery) {
      setValues(toValues(filters))
      setAppliedQuery(urlQuery)
    }
  }

  const apply = (next: Values) => {
    cancelTyping()
    const query = toQuery(next)

    if (query === urlQuery) {
      return
    }

    setAppliedQuery(query)
    startTransition(() => router.replace(query ? `/jobs?${query}` : "/jobs", { scroll: false }))
  }

  const [applyAfterTyping, cancelTyping] = useDebouncedCallback(apply, TYPING_DELAY)

  // Typing waits for a pause; every other change applies at once
  const update = (change: Partial<Values>, typing = false) => {
    const next = { ...values, ...change }
    setValues(next)

    if (typing) {
      applyAfterTyping(next)
    } else {
      apply(next)
    }
  }

  return (
    <form
      // Enter applies right away instead of waiting for the pause
      onSubmit={(event) => {
        event.preventDefault()
        apply(values)
      }}
      noValidate
      aria-busy={pending}
      aria-label="Filter jobs"
      className={GRID_CLASS}
    >
      <Field className="sm:col-span-2">
        <FieldLabel htmlFor="search">Search</FieldLabel>
        <Input
          id="search"
          name="search"
          type="search"
          placeholder="Title or description"
          maxLength={100}
          {...NO_AUTOFILL}
          value={values.search}
          onChange={(event) => update({ search: event.target.value }, true)}
          className="bg-card"
        />
      </Field>

      <Field>
        <FieldLabel htmlFor="zoneId">Zone</FieldLabel>
        <Select
          id="zoneId"
          items={zoneItems}
          value={values.zoneId}
          onValueChange={(zoneId) => update({ zoneId })}
        >
          <SelectTrigger className="bg-card w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {zoneItems.map((item) => (
              <SelectItem key={item.value ?? "all"} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field>
        <FieldLabel htmlFor="role">Role</FieldLabel>
        <Select
          id="role"
          items={roleItems}
          value={values.role}
          onValueChange={(role) => update({ role })}
        >
          <SelectTrigger className="bg-card w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {roleItems.map((item) => (
              <SelectItem key={item.value ?? "all"} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field>
        <FieldLabel htmlFor="status">Status</FieldLabel>
        <Select
          id="status"
          items={STATUS_OPTIONS}
          value={values.status}
          onValueChange={(status) => update({ status: status ?? DEFAULT_STATUS })}
        >
          <SelectTrigger className="bg-card w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field>
        <FieldLabel htmlFor="sort">Sort by</FieldLabel>
        <Select
          id="sort"
          items={SORT_OPTIONS}
          value={values.sort}
          onValueChange={(sort) => update({ sort: sort ?? DEFAULT_SORT })}
        >
          <SelectTrigger className="bg-card w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SORT_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
    </form>
  )
}

// One field while it loads: its label line, then a box the height of the input
function FieldSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <SkeletonText className="w-24 text-sm leading-snug" />
      <div className="skeleton h-8 rounded-lg" />
    </div>
  )
}

// The form while the zones load: the same grid and fields
export function JobFiltersFormSkeleton() {
  return (
    <div aria-hidden="true" className={GRID_CLASS}>
      <FieldSkeleton className="sm:col-span-2" />
      <FieldSkeleton />
      <FieldSkeleton />
      <FieldSkeleton />
      <FieldSkeleton />
    </div>
  )
}

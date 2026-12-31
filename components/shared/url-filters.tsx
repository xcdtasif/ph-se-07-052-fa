"use client"

import { SlidersHorizontal } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"

import { useFadeWhilePending } from "@/components/shared/scroll-link"
import { SearchInput } from "@/components/shared/search-input"
import { SkeletonText } from "@/components/shared/skeleton-text"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { DateInput, isWhole, NO_SUCH_DATE } from "@/components/ui/segmented-input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useDebouncedCallback } from "@/hooks/use-debounced-callback"
import { queryHref } from "@/lib/dashboard"
import { NO_AUTOFILL } from "@/lib/form"
import { cn } from "@/lib/utils"

// A picker's options; the first, with a null value, means no filter ("All areas")
type FilterItem = { label: string; value: string | null }

export type FilterSelect = {
  name: string
  label: string
  items: FilterItem[]
  // Until another picker is set, e.g. an area until a zone is picked
  disabled?: boolean
  // Filters that no longer fit once this one changes, e.g. the area when the zone changes
  resets?: string[]
}

// A date typed as day, month and year boxes (a range's end before its start is the page's to drop)
export type FilterDate = { name: string; label: string }

type Values = Record<string, string | undefined>

/*
Typing in the search box or a date waits for a pause this long before applying; picking an
option applies at once
*/
const TYPING_DELAY = 400

// The search box, when there is one, takes two columns, and each picker or date one
const COLUMNS: Record<number, string> = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-3",
  4: "sm:grid-cols-4",
  5: "sm:grid-cols-5",
  6: "sm:grid-cols-2 lg:grid-cols-6",
}

/*
Bare fields on the page, each under its label, white like cards. A single one is up to 24rem wide;
more share the row in columns. 1rem more below than the page's gap (2.5rem in all), so the list
under them doesn't read as one more field, stacked 1rem apart on a phone
*/
const filtersClass = (fields: number, search: boolean) =>
  fields + (search ? 1 : 0) === 1
    ? "mb-4 w-full max-w-sm"
    : cn("mb-4 grid items-start gap-4", COLUMNS[fields + (search ? 2 : 0)])

/*
On a phone, the pickers and dates wait behind a Filters button when they'd push the list out of
view: after a search box, or more than three of them
*/
const collapses = (fields: number, search: boolean) => search || fields > 3

/*
The box at its final size, so the list below doesn't move when the filters arrive; `selects`
counts the pickers and dates, `search` says whether there's a search box
*/
// A field's label over its input, as each filter is
function FieldSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {/* A label's line (text-sm, leading-snug) and its 8px gap, as Field lays them out */}
      <SkeletonText className="w-14 text-sm leading-snug" />
      <div className="skeleton h-8 rounded-lg" />
    </div>
  )
}

export function UrlFiltersSkeleton({
  selects,
  search = true,
}: {
  selects: number
  search?: boolean
}) {
  const collapsed = collapses(selects, search)

  return (
    <div className={filtersClass(selects, search)} aria-hidden="true">
      {(search || collapsed) && (
        <div className={cn("flex items-end gap-2", search ? "sm:col-span-2" : "sm:hidden")}>
          {search && <FieldSkeleton className="flex-1" />}
          {collapsed && <div className="skeleton h-8 w-22 rounded-lg sm:hidden" />}
        </div>
      )}
      {Array.from({ length: selects }, (_, index) => (
        <FieldSkeleton key={index} className={collapsed ? "hidden sm:flex" : undefined} />
      ))}
    </div>
  )
}

/*
A list's search box (when it has a `placeholder`), pickers and day pickers. They live in the URL
(`path` plus each one's name) and apply as they change, from page 1, replacing the URL so Back
leaves the page. The fields are kept in state, so typing keeps focus while results load; a URL
this form didn't produce (Back/Forward) resets them to it. While the next rows load, the list with
id `listId` fades
*/
export function UrlFilters({
  path,
  listId,
  label,
  placeholder,
  selects,
  dates = [],
  values,
  defaults = {},
}: {
  path: string
  listId: string
  label: string
  // The search box's hint; without one, the list has no search box
  placeholder?: string
  selects: FilterSelect[]
  dates?: FilterDate[]
  // The URL's current filters, by name; `search` is the search box
  values: Values
  // What a date shows while it's unset, e.g. the range Analytics reads by default
  defaults?: Values
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  useFadeWhilePending(listId, pending)
  const [current, setCurrent] = useState(values)

  const urlHref = queryHref(path, values)
  const [seenHref, setSeenHref] = useState(urlHref)
  const [appliedHref, setAppliedHref] = useState(urlHref)

  if (urlHref !== seenHref) {
    setSeenHref(urlHref)

    if (urlHref !== appliedHref) {
      setCurrent(values)
      setAppliedHref(urlHref)
    }
  }

  const apply = (next: Values) => {
    cancelTyping()
    const href = queryHref(path, { ...next, search: next.search?.trim() || undefined })

    if (href === urlHref) {
      return
    }

    setAppliedHref(href)
    startTransition(() => router.replace(href, { scroll: false }))
  }

  const [applyAfterTyping, cancelTyping] = useDebouncedCallback(apply, TYPING_DELAY)
  // The date fields whose boxes are whole but make no date
  const [impossible, setImpossible] = useState<Set<string>>(new Set())
  const search = placeholder !== undefined
  const collapsed = collapses(selects.length + dates.length, search)
  // Phones only, when `collapsed`: closed at first, so the list is in view
  const [open, setOpen] = useState(false)

  const filtersButton = collapsed && (
    <Button
      variant="outline"
      aria-expanded={open}
      aria-controls="more-filters"
      onClick={() => setOpen(!open)}
      className="bg-card dark:bg-card sm:hidden"
    >
      <SlidersHorizontal aria-hidden="true" />
      Filters
    </Button>
  )

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        apply(current)
      }}
      noValidate
      aria-busy={pending}
      aria-label={label}
      className={filtersClass(selects.length + dates.length, search)}
    >
      {search && (
        <Field className="sm:col-span-2">
          <FieldLabel htmlFor="search">Search</FieldLabel>
          <div className="flex gap-2">
            <SearchInput
              id="search"
              name="search"
              placeholder={placeholder}
              maxLength={100}
              {...NO_AUTOFILL}
              value={current.search ?? ""}
              onChange={(event) => {
                const next = { ...current, search: event.target.value }
                setCurrent(next)
                applyAfterTyping(next)
              }}
              onClear={() => {
                const next = { ...current, search: undefined }
                setCurrent(next)
                apply(next)
              }}
            />
            {filtersButton}
          </div>
        </Field>
      )}
      {!search && filtersButton && <div className="sm:hidden">{filtersButton}</div>}

      {/* `contents`, so the fields are cells of the form's grid */}
      <div id="more-filters" className={collapsed && !open ? "hidden sm:contents" : "contents"}>
        {selects.map(({ name, label: selectLabel, items, disabled, resets = [] }) => (
          <Field key={name}>
            <FieldLabel htmlFor={name}>{selectLabel}</FieldLabel>
            <Select
              id={name}
              items={items}
              disabled={disabled}
              value={current[name] ?? null}
              onValueChange={(value) => {
                const next = {
                  ...current,
                  ...Object.fromEntries(resets.map((reset) => [reset, undefined])),
                  [name]: value ?? undefined,
                }
                setCurrent(next)
                apply(next)
              }}
            >
              <SelectTrigger className="bg-card w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {items.map((item) => (
                  <SelectItem key={item.value ?? "all"} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        ))}

        {dates.map(({ name, label: dateLabel }) => (
          <Field key={name} data-invalid={impossible.has(name)}>
            <FieldLabel htmlFor={name}>{dateLabel}</FieldLabel>
            <DateInput
              id={name}
              className="bg-card dark:bg-card"
              value={current[name] ?? defaults[name] ?? ""}
              invalid={impossible.has(name)}
              onChange={(value, parts) => {
                // Whole boxes that make no date (30 February) say so and change nothing
                setImpossible((names) => {
                  const next = new Set(names)
                  next[!value && isWhole(parts) ? "add" : "delete"](name)
                  return next
                })

                // A half-typed date changes nothing; a whole one or emptied boxes apply
                if (!value && parts.some(Boolean)) {
                  return
                }

                const next = { ...current, [name]: value || undefined }
                setCurrent(next)
                applyAfterTyping(next)
              }}
            />
            {impossible.has(name) && <FieldError>{NO_SUCH_DATE}</FieldError>}
          </Field>
        ))}
      </div>
    </form>
  )
}

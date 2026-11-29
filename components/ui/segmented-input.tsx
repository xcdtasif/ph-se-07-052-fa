"use client"

import { cn } from "cn"
import { useRef, useState, type ComponentProps, type KeyboardEvent } from "react"

// `max` is the highest value: a first digit that can't start a two-digit one is padded and done
type Segment = { name: string; length: number; placeholder: string; max?: number }

type SegmentedProps = Omit<
  ComponentProps<typeof SegmentedInput>,
  "segments" | "separator" | "split" | "parse"
>

/*
A value typed as a few short digit boxes in one field, like "29 / 11 / 2026" or "08 : 30", in
place of the browser's date and time inputs, which look different on every device. A box moves to
the next once full and back on Backspace when empty; one digit is padded ("7" to "07") when the
box is left. `parse` turns the boxes into the value, "" until they make a whole, valid one
*/
function SegmentedInput({
  id,
  segments,
  separator,
  value,
  split,
  parse,
  onChange,
  onBlur,
  invalid,
  centered = false,
  className,
}: {
  id?: string
  segments: Segment[]
  separator: string
  value: string
  // The boxes for a whole value
  split: (value: string) => string[]
  parse: (parts: string[]) => string
  onChange: (value: string, parts: string[]) => void
  onBlur?: () => void
  invalid?: boolean
  centered?: boolean
  className?: string
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([])
  const [parts, setParts] = useState(() => (value ? split(value) : segments.map(() => "")))
  // The value last passed in: only a change to it re-fills the boxes
  const [given, setGiven] = useState(value)
  /*
  The boxes as last changed, for the handlers: moving to the next box blurs this one (padding it)
  within the same keystroke, before a re-render would hand them the new boxes
  */
  const latest = useRef(parts)

  /*
  A new value from outside (a reset, a default, Back) shows in the boxes, unless the boxes already
  make it. A value that stays put while the boxes change (a filter ignoring a half-typed date) is
  left alone, so the typing isn't undone
  */
  if (value !== given) {
    setGiven(value)

    if (value !== parse(parts)) {
      const next = value ? split(value) : segments.map(() => "")
      latest.current = next
      setParts(next)
    }
  }

  const update = (next: string[]) => {
    latest.current = next
    setParts(next)
    onChange(parse(next), next)
  }

  /*
  Typed digits always add to the end of the box, wherever the caret is (the boxes are a few digits
  long), and a full box starts again. What was typed is the new text less the box's digits, so it
  doesn't hang on the caret or the event (phone keyboards differ); text that got shorter, a
  deletion or typing over a selection, is taken as it is. A first digit too big to start a valid
  pair ("8" for an hour) is the whole value
  */
  const type = (index: number, raw: string) => {
    const { length, max } = segments[index]
    const current = latest.current[index]
    const rawDigits = raw.replace(/\D/g, "")
    let typed = rawDigits

    for (const digit of current) {
      typed = typed.replace(digit, "")
    }

    let digits =
      rawDigits.length > current.length
        ? (current.length >= length ? "" : current) + typed
        : rawDigits
    digits = digits.slice(0, length)

    if (max !== undefined && length === 2 && digits.length === 1 && Number(digits) * 10 > max) {
      digits = `0${digits}`
    }

    update(latest.current.map((part, i) => (i === index ? digits : part)))

    if (digits.length === length) {
      refs.current[index + 1]?.focus()
    }
  }

  const keyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace" && latest.current[index] === "" && index > 0) {
      event.preventDefault()
      refs.current[index - 1]?.focus()
    }
  }

  const pad = (index: number) => {
    const part = latest.current[index]

    if (part.length === 1 && segments[index].length === 2) {
      update(latest.current.map((p, i) => (i === index ? part.padStart(2, "0") : p)))
    }
  }

  return (
    <div
      role="group"
      className={cn(
        "flex h-8 w-full min-w-0 items-center gap-1 rounded-lg border border-input bg-foreground/4 px-2.5 text-sm tabular-nums transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        centered && "justify-center",
        className,
      )}
      aria-invalid={invalid || undefined}
      // A press on the field's padding or separators goes to its first empty box, else its first
      onMouseDown={(event) => {
        if (event.target instanceof HTMLInputElement) {
          return
        }

        event.preventDefault()
        const empty = latest.current.findIndex((part) => part === "")
        refs.current[empty === -1 ? 0 : empty]?.focus()
      }}
      // Leaving the field, not moving between its boxes, counts as leaving it
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          onBlur?.()
        }
      }}
    >
      {segments.map((segment, index) => (
        <span key={segment.name} className="contents">
          {index > 0 && (
            <span aria-hidden="true" className="text-muted-foreground">
              {separator}
            </span>
          )}
          <input
            ref={(element) => {
              refs.current[index] = element
            }}
            id={index === 0 ? id : undefined}
            aria-label={segment.name}
            inputMode="numeric"
            autoComplete="off"
            placeholder={segment.placeholder}
            value={parts[index]}
            onChange={(event) => type(index, event.target.value)}
            onKeyDown={(event) => keyDown(index, event)}
            onBlur={() => pad(index)}
            onFocus={(event) => event.target.select()}
            className="placeholder:text-muted-foreground bg-transparent text-center outline-none"
            // Room for its digits (a placeholder letter is a touch wider than a digit)
            style={{ width: `${segment.length + 0.6}ch` }}
          />
        </span>
      ))}
    </div>
  )
}

const DATE_SEGMENTS: Segment[] = [
  { name: "Day", length: 2, placeholder: "DD", max: 31 },
  { name: "Month", length: 2, placeholder: "MM", max: 12 },
  { name: "Year", length: 4, placeholder: "YYYY" },
]

// "2026-11-29" from day, month and year, when they make a real date (no 31 November)
const parseDate = ([day, month, year]: string[]) => {
  if (year.length !== 4 || !day || !month) {
    return ""
  }

  const [d, m, y] = [Number(day), Number(month), Number(year)]
  const date = new Date(Date.UTC(y, m - 1, d))

  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
    return ""
  }

  return `${year}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`
}

export const NO_SUCH_DATE = "That date doesn't exist"

// Whether every box is full: a date that's whole but not real (30 February) is no such date
export const isWhole = (parts: string[]) =>
  parts.every((part, index) => part.length === DATE_SEGMENTS[index].length)

/*
A calendar date as day, month and year boxes; the value is "2026-11-29", or "" until the boxes
make a real date. `onChange`'s second argument has the boxes, so a caller can tell a half-typed
date from an empty field
*/
export function DateInput(props: SegmentedProps) {
  return (
    <SegmentedInput
      {...props}
      segments={DATE_SEGMENTS}
      separator="/"
      split={(value) => {
        const [year, month, day] = value.split("-")

        return [day, month, year]
      }}
      parse={parseDate}
    />
  )
}

const TIME_SEGMENTS: Segment[] = [
  { name: "Hour", length: 2, placeholder: "HH", max: 23 },
  { name: "Minute", length: 2, placeholder: "MM", max: 59 },
]

// "08:30" from an hour (0 to 23) and a minute (0 to 59); "24:00" too for an end of day
const parseTime = ([hour, minute]: string[], endOfDay: boolean) => {
  const time = `${hour.padStart(2, "0")}:${minute.padStart(2, "0")}`

  if (endOfDay && time === "24:00") {
    return time
  }

  return hour && minute && Number(hour) <= 23 && Number(minute) <= 59 ? time : ""
}

/*
A 24-hour clock time as hour and minute boxes; the value is "08:30", or "" until both are valid.
`endOfDay` takes "24:00" as well, the midnight that ends a day
*/
export function TimeInput({ endOfDay = false, ...props }: SegmentedProps & { endOfDay?: boolean }) {
  return (
    <SegmentedInput
      {...props}
      segments={TIME_SEGMENTS}
      separator=":"
      split={(value) => value.split(":")}
      parse={(parts) => parseTime(parts, endOfDay)}
    />
  )
}

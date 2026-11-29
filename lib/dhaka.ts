/*
Days in Dhaka (UTC+6, no daylight saving), as the backend counts them: load shedding days, job
posting deadlines. Dates are "YYYY-MM-DD" strings, times "HH:MM"
*/
const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000

// The Dhaka day an instant falls on
export const dhakaDayOf = (instant: Date | string) =>
  new Date(new Date(instant).getTime() + DHAKA_OFFSET_MS).toISOString().slice(0, 10)

// The Dhaka clock time of an instant, like "09:00"
export const dhakaTimeOf = (instant: Date | string) =>
  new Date(new Date(instant).getTime() + DHAKA_OFFSET_MS).toISOString().slice(11, 16)

export const shiftDay = (date: string, days: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)

// A slot's end as a clock time: "24:00" when it ends at the midnight closing its start's day
export const dhakaEndTimeOf = (startsAt: Date | string, endsAt: Date | string) =>
  dhakaTimeOf(endsAt) === "00:00" && dhakaDayOf(endsAt) === shiftDay(dhakaDayOf(startsAt), 1)
    ? "24:00"
    : dhakaTimeOf(endsAt)

// A Dhaka day and clock time as an instant
export const dhakaInstant = (date: string, time: string) => new Date(`${date}T${time}:00+06:00`)

export const isDate = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) && dhakaDayOf(dhakaInstant(value, "00:00")) === value

const dayFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
})

// "Saturday 28 Nov"
export const formatDay = (date: string) => dayFormat.format(new Date(`${date}T00:00:00Z`))

/*
Fixed locale and time zone, so the server and the browser format the same value the same way
(a mismatch would break hydration)
*/
const dateTimeFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Dhaka",
})

// "27 Nov 2026, 11:27"
export const formatDateTime = (iso: string) => dateTimeFormat.format(new Date(iso))

const shortFormat = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  day: "2-digit",
  month: "2-digit",
  hourCycle: "h23",
  timeZone: "Asia/Dhaka",
})

// "00:36 29-11": Dhaka time then day and month, for where a full date won't fit
export const formatShortDateTime = (iso: string) => {
  const part = Object.fromEntries(
    shortFormat.formatToParts(new Date(iso)).map(({ type, value }) => [type, value]),
  )

  return `${part.hour}:${part.minute} ${part.day}-${part.month}`
}

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" })

// A calendar date from the backend, like "2026-12-18", as "18 Dec 2026"
export const formatDate = (date: string) => dateFormat.format(new Date(`${date}T00:00:00Z`))

const bdtFormat = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 })

// Whole taka, like "BDT 1,000"; the ৳ sign isn't in Geist, so its fallback font varies by browser
export const formatBdt = (amount: number) => `BDT ${bdtFormat.format(amount)}`

// Text on one line, cut at a word's end near `max` characters with an ellipsis when longer
export const clip = (text: string, max: number) => {
  const line = text.replace(/\s+/g, " ").trim()

  if (line.length <= max) {
    return line
  }

  const cut = line.slice(0, max)
  const lastSpace = cut.lastIndexOf(" ")

  return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`
}

/*
A file's size, like "312 KB" or "1.4 MB", in the same units as upload limits (1 MB = 1024 KB).
Rounded up, so a file just over a limit never shows as within it: 2 MB and 1 byte is "2.1 MB"
*/
export const formatFileSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.ceil(bytes / 1024))} KB`
    : `${(Math.ceil((bytes / (1024 * 1024)) * 10) / 10).toFixed(1)} MB`

import { z } from "zod"

import { dhakaDayOf, isDate, shiftDay } from "@/lib/dhaka"

// How far ahead a deadline can be, as the backend allows
const DEADLINE_DAYS = 90

// The field's text as a number. A blank field is missing, not 0: Number("") is 0, so it's NaN
// here, which fails like any other text that isn't a number
const wholeNumber = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .transform((value) => (value === "" ? Number.NaN : Number(value)))
    .pipe(
      z
        .number({ error: `Enter the ${label} as a whole number` })
        .int(`Enter the ${label} as a whole number`)
        .min(min, `The ${label} must be at least ${min.toLocaleString("en-GB")}`)
        .max(max, `The ${label} can be at most ${max.toLocaleString("en-GB")}`),
    )

// Mirrors the backend's create body (docs/api-docs/job-posting.md#create-job-posting)
export const postingSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(5, "Give a title of at least 5 characters")
      .max(120, "Keep the title under 120 characters"),
    description: z
      .string()
      .trim()
      .min(20, "Describe the job in at least 20 characters")
      .max(5000, "Keep the description under 5,000 characters"),
    vacancies: wholeNumber(1, 50, "number of vacancies"),
    applicationFee: wholeNumber(100, 10000, "fee"),
    deadline: z
      .string()
      .refine(isDate, "Pick the last day to apply")
      .refine(
        (date) => !isDate(date) || date >= dhakaDayOf(new Date()),
        "The last day to apply can't be in the past",
      )
      .refine(
        (date) => !isDate(date) || date <= shiftDay(dhakaDayOf(new Date()), DEADLINE_DAYS),
        `Pick a last day within the next ${DEADLINE_DAYS} days`,
      ),
    // Strings in, as the form holds them ("" before a choice)
    role: z.string().pipe(z.enum(["TECHNICIAN", "ZONE_MANAGER"], { error: "Choose a role" })),
    zoneId: z.uuid({ error: "Choose a zone" }),
    // Only an edit sends it; a new posting opens
    status: z.string().pipe(z.enum(["OPEN", "CLOSED"], { error: "Choose a status" })),
  })
  .refine((posting) => posting.role !== "ZONE_MANAGER" || posting.vacancies === 1, {
    path: ["vacancies"],
    message: "A zone has one Zone Manager, so this posting has one vacancy",
  })

export type PostingField = keyof z.input<typeof postingSchema>

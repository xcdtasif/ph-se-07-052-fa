import { z } from "zod"

// Mirrors the backend's names and codes (docs/api-docs/grid.md); codes are stored uppercase
const nameSchema = z
  .string()
  .trim()
  .min(2, "Enter a name of at least 2 characters")
  .max(100, "The name can be at most 100 characters")

const codeSchema = z
  .string()
  .trim()
  // Stops here when too short, so an empty code shows one message
  .min(2, { error: "Enter a code of at least 2 characters", abort: true })
  .max(20, "The code can be at most 20 characters")
  .regex(/^[A-Za-z0-9]+(-[A-Za-z0-9]+)*$/, "Use letters and digits, split by single hyphens")
  .transform((code) => code.toUpperCase())

// An area has only a name; a zone or feeder a code too
export const namedSchema = z.object({ name: nameSchema })
export const codedSchema = namedSchema.extend({ code: codeSchema })

export type GridField = keyof z.infer<typeof codedSchema>

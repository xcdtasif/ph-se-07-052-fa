import { z } from "zod"

import { nameSchema } from "@/lib/schemas"

// Mirrors PATCH /users/me in the backend docs/api-docs/user.md: only the name can change
export const profileSchema = z.object({ name: nameSchema })

export type ProfileField = keyof z.infer<typeof profileSchema>

/*
Mirrors POST and PATCH /customers/me in the backend docs/api-docs/customer.md: the area is
required, the meter number optional (left empty, a profile's is cleared)
*/
export const connectionSchema = z.object({
  areaId: z.uuid({ error: "Choose your area" }),
  meterNumber: z
    .string()
    .trim()
    .regex(/^(\d{12})?$/, { error: "Meter number must be 12 digits" }),
})

export type ConnectionField = keyof z.infer<typeof connectionSchema>

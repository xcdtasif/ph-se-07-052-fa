import { z } from "zod"

import { phoneSchema } from "@/lib/schemas"
import type { ServiceRequestType } from "@/lib/types"

const areaId = z.uuid({ error: "Choose an area" })
const address = z
  .string()
  .trim()
  .min(5, { error: "Enter the house and road" })
  .max(200, { error: "Keep it to 200 characters" })
const reason = z
  .string()
  .trim()
  .min(3, { error: "Say why in a few words" })
  .max(500, { error: "Keep it to 500 characters" })

// Each type's fields, mirroring POST /service-requests in the backend docs/api-docs/service-request.md
export const REQUEST_SCHEMAS = {
  CONNECTION: z.object({ areaId, address, phone: phoneSchema }),
  MOVE: z.object({ areaId, address }),
  METER_CHANGE: z.object({ reason }),
  DISCONNECTION: z.object({ reason }),
} satisfies Record<ServiceRequestType, z.ZodObject>

export type RequestField = "areaId" | "address" | "phone" | "reason"

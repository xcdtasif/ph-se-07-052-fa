import type { OutageCause } from "./types"

// What the technician found, as the status page and the technician's forms name it
export const CAUSE_LABELS: Record<OutageCause, string> = {
  TRANSFORMER_FAULT: "Transformer fault",
  CABLE_DAMAGE: "Cable damage",
  EMERGENCY_MAINTENANCE: "Emergency maintenance",
  TEMPORARY_TRIP: "Temporary trip",
  OTHER: "Other",
}

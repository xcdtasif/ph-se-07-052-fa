import type { EmployeeRole } from "./types"

// Each job's name, for the server pages and the client forms alike
export const ROLE_LABELS: Record<EmployeeRole, string> = {
  ADMIN: "Admin",
  ZONE_MANAGER: "Zone Manager",
  TECHNICIAN: "Technician",
}

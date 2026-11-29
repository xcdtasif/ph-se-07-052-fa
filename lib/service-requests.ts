import type { ServiceRequest, ServiceRequestType } from "./types"

export const SERVICE_REQUEST_LABELS: Record<ServiceRequestType, string> = {
  CONNECTION: "New connection",
  MOVE: "Move",
  METER_CHANGE: "Meter change",
  DISCONNECTION: "Disconnection",
}

// Still being handled: waiting for review, or approved and waiting for its fee. A user has one at most
export const isOpenRequest = (request: ServiceRequest) =>
  request.status === "PENDING" || request.status === "APPROVED"

// Where a user follows their connection and its requests
export const CONNECTION_HREF = "/dashboard/connection"

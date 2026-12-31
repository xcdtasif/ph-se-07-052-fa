import type { Metadata } from "next"
import { Suspense } from "react"

import { ApiError } from "@/components/shared/api-error"
import { DetailList, DetailListSkeleton } from "@/components/shared/detail-list"
import { FormCardSkeleton } from "@/components/shared/form-card-skeleton"
import { LoadingArea } from "@/components/shared/loading-area"
import { RequestStatusBadge } from "@/components/shared/request-status-badge"
import { SkeletonButton } from "@/components/shared/skeleton-button"
import { SkeletonText } from "@/components/shared/skeleton-text"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { authFetch, getCurrentUser } from "@/lib/auth-fetch"
import { getConnectionHint } from "@/lib/connection-cookie"
import { connectionHintOf, type ConnectionHint } from "@/lib/connection-hint"
import { formatBdt, formatDateTime } from "@/lib/format"
import { getAreas } from "@/lib/grid"
import { FORM_COLUMN } from "@/lib/layout"
import { parsePage } from "@/lib/pagination"
import { getServiceFees } from "@/lib/service-fees"
import { isOpenRequest, SERVICE_REQUEST_LABELS } from "@/lib/service-requests"
import type { ServiceRequest, ServiceRequestType } from "@/lib/types"
import { cn } from "@/lib/utils"

import { RememberConnection } from "../../_components/remember-connection"
import {
  CancelRequestButton,
  ConnectionRequestForm,
  PayRequestButton,
  RequestDialog,
} from "./_components/request-forms"
import { RequestHistory, RequestHistorySkeleton } from "./_components/request-history"

export const metadata: Metadata = {
  title: "Connection",
}

// The facts of a connection or request, N/A for anything missing
const Details = ({ rows }: { rows: { label: string; value: string | null }[] }) => (
  <DetailList rows={rows.map(({ label, value }) => ({ label, value: value ?? "N/A" }))} />
)

// The open request: what it's for, where it stands, and paying or cancelling it
function OpenRequestCard({ request }: { request: ServiceRequest }) {
  const approved = request.status === "APPROVED"

  return (
    <Card>
      <CardHeader className="flex items-center justify-between gap-4">
        <CardTitle>
          <h2>{SERVICE_REQUEST_LABELS[request.type]} request</h2>
        </CardTitle>
        <RequestStatusBadge status={request.status} />
      </CardHeader>
      <CardContent>
        <Details
          rows={[
            { label: "Area", value: request.area.name },
            { label: "Zone", value: request.area.feeder.zone.name },
            ...(request.reason ? [] : [{ label: "Address", value: request.address }]),
            { label: "Meter number", value: request.meterNumber },
            { label: "Fee", value: request.fee === null ? null : formatBdt(request.fee) },
            { label: "Sent", value: formatDateTime(request.createdAt) },
          ]}
        />
      </CardContent>
      <CardFooter className="flex flex-wrap justify-center gap-3">
        {approved && request.fee !== null && <PayRequestButton requestId={request.id} />}
        <CancelRequestButton requestId={request.id} />
      </CardFooter>
    </Card>
  )
}

/*
Reads the user, their newest request (an open one is always the newest, as there's only one at a
time), the fees and the areas. Per-user, so it sits inside <Suspense>
*/
async function ConnectionPanel() {
  const [me, latest, fees, areas] = await Promise.all([
    getCurrentUser(),
    authFetch<ServiceRequest[]>("/service-requests/me?limit=1"),
    getServiceFees(),
    getAreas(),
  ])

  const failure = [me, latest, fees, areas].find((result) => !result.success)

  if (failure && !failure.success) {
    return <ApiError error={failure} />
  }

  if (!me.success || !latest.success || !fees.success || !areas.success) {
    return null
  }

  const newest = latest.data[0]
  const open = newest && isOpenRequest(newest) ? newest : null
  const feeOf = (type: ServiceRequestType) =>
    fees.data.find((fee) => fee.type === type)?.amount ?? null
  const { customer, phone } = me.data
  const area = customer && areas.data.find(({ id }) => id === customer.areaId)

  return (
    <div className="flex flex-col gap-6">
      <RememberConnection hint={connectionHintOf(me.data, newest)} />
      {customer ? (
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Your connection</h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Details
              rows={[
                { label: "Area", value: area?.name ?? null },
                { label: "Zone", value: area?.feeder.zone.name ?? null },
                { label: "Address", value: customer.address },
                { label: "Meter number", value: customer.meterNumber },
                { label: "Phone", value: phone },
              ]}
            />
          </CardContent>
          {/* One request at a time, so these wait while one is open */}
          {!open && (
            <CardFooter className="flex flex-wrap justify-center gap-3">
              <RequestDialog type="MOVE" areas={areas.data} fee={feeOf("MOVE")} />
              <RequestDialog type="METER_CHANGE" areas={areas.data} fee={feeOf("METER_CHANGE")} />
              <RequestDialog type="DISCONNECTION" areas={areas.data} fee={null} />
            </CardFooter>
          )}
        </Card>
      ) : (
        !open && (
          <Card>
            <CardHeader>
              <CardTitle>
                <h2>Request a connection</h2>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ConnectionRequestForm areas={areas.data} phone={phone} fee={feeOf("CONNECTION")} />
            </CardContent>
          </Card>
        )
      )}
      {open && <OpenRequestCard request={open} />}
    </div>
  )
}

/*
What the cookie says the user has: their connection's card or the request form, and an open request's
card, which takes the place of the form and of the connection's buttons
*/
function ConnectionSkeleton({ connected, openRequest }: ConnectionHint) {
  return (
    <LoadingArea className="flex flex-col gap-6">
      {connected && (
        <Card>
          <CardHeader>
            <SkeletonText className="w-32 text-base leading-snug" />
          </CardHeader>
          <CardContent>
            <DetailListSkeleton count={5} />
          </CardContent>
          {!openRequest && (
            <CardFooter className="flex flex-wrap justify-center gap-3">
              {["Move", "Change meter", "Disconnect"].map((label) => (
                <SkeletonButton key={label} label={label} size="sm" className="text-sm" />
              ))}
            </CardFooter>
          )}
        </Card>
      )}
      {!connected && !openRequest && (
        <FormCardSkeleton fields={4} titleWidth="w-40" button="Request a connection" fee />
      )}
      {openRequest && (
        <Card>
          <CardHeader className="flex items-center justify-between gap-4">
            <SkeletonText className="w-40 text-base leading-snug" />
            <span className="skeleton h-5 w-20 rounded-full" />
          </CardHeader>
          <CardContent>
            {/* A connected customer's request has a reason rather than an address, but for a move */}
            <DetailListSkeleton count={connected ? 5 : 6} />
          </CardContent>
          <CardFooter className="flex justify-center">
            <SkeletonButton label="Cancel request" size="sm" className="text-sm" />
          </CardFooter>
        </Card>
      )}
    </LoadingArea>
  )
}

async function History({ searchParams }: Pick<PageProps<"/dashboard/connection">, "searchParams">) {
  const page = parsePage((await searchParams).page)

  return <RequestHistory page={page} />
}

// Reads the cookie, so the skeletons have the user's own shape before the API answers
async function ConnectionShape({
  searchParams,
}: Pick<PageProps<"/dashboard/connection">, "searchParams">) {
  const hint = await getConnectionHint()

  return (
    <>
      <Suspense fallback={<ConnectionSkeleton {...hint} />}>
        <ConnectionPanel />
      </Suspense>

      <section aria-labelledby="requests-heading" className="flex flex-col gap-4">
        <h2 id="requests-heading" className="text-lg font-semibold tracking-tight">
          Requests
        </h2>
        {/* A page change jumps here, to the top of the table */}
        <div id="requests" className="jump-target-4">
          <Suspense fallback={<RequestHistorySkeleton connected={hint.connected} />}>
            <History searchParams={searchParams} />
          </Suspense>
        </div>
      </section>
    </>
  )
}

export default function ConnectionPage({ searchParams }: PageProps<"/dashboard/connection">) {
  return (
    // One column, like the account page
    <section className={cn(FORM_COLUMN, "flex flex-col gap-6")}>
      {/* The shape comes with the request; this keeps the footer from showing and moving */}
      <Suspense fallback={<div className="min-h-dvh" />}>
        <ConnectionShape searchParams={searchParams} />
      </Suspense>
    </section>
  )
}

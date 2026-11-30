import type { Metadata } from "next"
import { Suspense } from "react"
import { z } from "zod"

import { ApiError } from "@/components/shared/api-error"
import { Loader } from "@/components/shared/loader"
import { UrlFilters, UrlFiltersSkeleton } from "@/components/shared/url-filters"
import { getCurrentUser } from "@/lib/auth-fetch"
import { getAreas } from "@/lib/grid"
import { parsePage } from "@/lib/pagination"

import { ZoneCustomers } from "./_components/zone-customers"

export const metadata: Metadata = {
  title: "Customers",
}

// Mirrors the backend's list query; a bad value is dropped, so the rest still apply
const searchSchema = z.string().trim().min(1).max(100).optional().catch(undefined)
const areaIdSchema = z.uuid().optional().catch(undefined)

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)

/*
Reads the URL, so it renders at request time. The area picker offers the Zone Manager's own
zone's areas; a new filter or page keeps the current rows, faded, until the next ones swap in
*/
async function CustomersList({
  searchParams,
}: Pick<PageProps<"/dashboard/customers">, "searchParams">) {
  const [query, me, areas] = await Promise.all([searchParams, getCurrentUser(), getAreas()])
  const page = parsePage(query.page)
  const search = searchSchema.parse(first(query.search))
  const areaId = areaIdSchema.parse(first(query.areaId))

  if (!me.success) {
    return <ApiError error={me} />
  }

  if (!areas.success) {
    return <ApiError error={areas} />
  }

  const zoneId = me.data.employee?.zoneId
  const zoneAreas = areas.data.filter((area) => area.feeder.zone.id === zoneId)

  return (
    <div className="flex flex-col gap-6">
      <UrlFilters
        path="/dashboard/customers"
        listId="customers"
        label="Filter customers"
        placeholder="Name, email, phone or meter number"
        selects={[
          {
            name: "areaId",
            label: "Area",
            items: [
              { label: "All areas", value: null },
              ...zoneAreas.map((area) => ({ label: area.name, value: area.id })),
            ],
          },
        ]}
        values={{ search, areaId }}
      />
      {/* A page change jumps here, to the top of the table */}
      <div id="customers" className="jump-target-4">
        <Suspense fallback={<Loader />}>
          <ZoneCustomers page={page} search={search} areaId={areaId} />
        </Suspense>
      </div>
    </div>
  )
}

// The first load: the filters' box too, so the table doesn't move down when it arrives
function CustomersPageSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden="true">
      <UrlFiltersSkeleton selects={1} />
      <Loader />
    </div>
  )
}

/*
The Zone Manager's zone's active connections, to correct an address or disconnect. Zone Managers
only: the backend refuses anyone else, and the error shows in place
*/
export default function CustomersPage({ searchParams }: PageProps<"/dashboard/customers">) {
  return (
    <section className="flex flex-col gap-6">
      <Suspense fallback={<CustomersPageSkeleton />}>
        <CustomersList searchParams={searchParams} />
      </Suspense>
    </section>
  )
}

import type { Metadata } from "next"
import { Suspense } from "react"
import { z } from "zod"

import { AdminOnly } from "@/components/shared/admin-only"
import { ApiError } from "@/components/shared/api-error"
import { Loader } from "@/components/shared/loader"
import { UrlFilters, UrlFiltersSkeleton } from "@/components/shared/url-filters"
import { getZones } from "@/lib/grid"
import { parsePage } from "@/lib/pagination"
import { ROLE_LABELS } from "@/lib/roles"
import { EMPLOYEE_ROLES } from "@/lib/types"

import { AdminEmployees } from "./_components/admin-employees"

export const metadata: Metadata = {
  title: "Employees",
}

// Mirrors the backend's list query; a bad value is dropped, so the rest still apply
const searchSchema = z.string().trim().min(1).max(100).optional().catch(undefined)
const roleSchema = z.enum(EMPLOYEE_ROLES).optional().catch(undefined)
const zoneIdSchema = z.uuid().optional().catch(undefined)

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)

// Reads the URL, so it renders at request time; a new filter or page fades the current rows
async function EmployeesList({
  searchParams,
}: Pick<PageProps<"/dashboard/employees">, "searchParams">) {
  const [query, zones] = await Promise.all([searchParams, getZones()])
  const page = parsePage(query.page)
  const search = searchSchema.parse(first(query.search))
  const role = roleSchema.parse(first(query.role))
  const zoneId = zoneIdSchema.parse(first(query.zoneId))

  if (!zones.success) {
    return <ApiError error={zones} />
  }

  return (
    <div className="flex flex-col gap-6">
      <UrlFilters
        path="/dashboard/employees"
        listId="employees"
        label="Filter employees"
        placeholder="Name or email"
        selects={[
          {
            name: "role",
            label: "Role",
            items: [
              { label: "All roles", value: null },
              ...EMPLOYEE_ROLES.map((value) => ({ label: ROLE_LABELS[value], value })),
            ],
          },
          {
            name: "zoneId",
            label: "Zone",
            items: [
              { label: "All zones", value: null },
              ...zones.data.map((zone) => ({ label: zone.name, value: zone.id })),
            ],
          },
        ]}
        values={{ search, role, zoneId }}
      />
      {/* A page change jumps here, to the top of the table */}
      <div id="employees" className="jump-target-4">
        <Suspense fallback={<Loader />}>
          <AdminEmployees page={page} search={search} role={role} zoneId={zoneId} />
        </Suspense>
      </div>
    </div>
  )
}

// The first load: the filters' box too, so the table doesn't move down when it arrives
function EmployeesPageSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden="true">
      <UrlFiltersSkeleton selects={2} />
      <Loader />
    </div>
  )
}

/*
Every active employee, for an admin to end an employment. Admins only: a Zone Manager may list
their technicians through the same endpoint, but not here
*/
export default function EmployeesPage({ searchParams }: PageProps<"/dashboard/employees">) {
  return (
    <section className="flex flex-col gap-6">
      <Suspense fallback={<EmployeesPageSkeleton />}>
        <AdminOnly>
          <EmployeesList searchParams={searchParams} />
        </AdminOnly>
      </Suspense>
    </section>
  )
}

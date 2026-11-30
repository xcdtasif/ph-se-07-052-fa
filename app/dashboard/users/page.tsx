import type { Metadata } from "next"
import { Suspense } from "react"
import { z } from "zod"

import { AdminOnly } from "@/components/shared/admin-only"
import { Loader } from "@/components/shared/loader"
import { UrlFilters, UrlFiltersSkeleton, type FilterSelect } from "@/components/shared/url-filters"
import { parsePage } from "@/lib/pagination"
import { ROLE_LABELS } from "@/lib/roles"
import { USER_ROLES, type UserRole } from "@/lib/types"

import { AdminUsers } from "./_components/admin-users"

export const metadata: Metadata = {
  title: "Users",
}

const roleLabel = (role: UserRole) => (role === "CUSTOMER" ? "Customer" : ROLE_LABELS[role])

// The orders the backend offers; newest first is its default, so it needs no param
const SORTS = [
  { label: "Newest first", value: null },
  { label: "Oldest first", value: "createdAt-asc" },
  { label: "Name, A to Z", value: "name-asc" },
  { label: "Name, Z to A", value: "name-desc" },
  { label: "Email, A to Z", value: "email-asc" },
]

const SELECTS: FilterSelect[] = [
  {
    name: "role",
    label: "Role",
    items: [
      { label: "All roles", value: null },
      ...USER_ROLES.map((value) => ({ label: roleLabel(value), value })),
    ],
  },
  {
    name: "isBanned",
    label: "Status",
    items: [
      { label: "All statuses", value: null },
      { label: "Active", value: "false" },
      { label: "Banned", value: "true" },
    ],
  },
  { name: "sort", label: "Order", items: SORTS },
]

// Mirrors the backend's list query; a bad value is dropped, so the rest still apply
const searchSchema = z.string().trim().min(1).max(100).optional().catch(undefined)
const roleSchema = z.enum(USER_ROLES).optional().catch(undefined)
const isBannedSchema = z.enum(["true", "false"]).optional().catch(undefined)
const sortSchema = z
  .enum(SORTS.flatMap(({ value }) => (value ? [value] : [])))
  .optional()
  .catch(undefined)

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)

// Reads the URL, so it renders at request time; a new filter or page fades the current rows
async function UsersList({ searchParams }: Pick<PageProps<"/dashboard/users">, "searchParams">) {
  const query = await searchParams
  const page = parsePage(query.page)
  const filters = {
    search: searchSchema.parse(first(query.search)),
    role: roleSchema.parse(first(query.role)),
    isBanned: isBannedSchema.parse(first(query.isBanned)),
    sort: sortSchema.parse(first(query.sort)),
  }

  return (
    <div className="flex flex-col gap-6">
      <UrlFilters
        path="/dashboard/users"
        listId="users"
        label="Filter users"
        placeholder="Name or email"
        selects={SELECTS}
        values={filters}
      />
      {/* A page change jumps here, to the top of the table */}
      <div id="users" className="jump-target-4">
        <Suspense fallback={<Loader />}>
          <AdminUsers page={page} filters={filters} />
        </Suspense>
      </div>
    </div>
  )
}

// The first load: the filters' box too, so the table doesn't move down when it arrives
function UsersPageSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden="true">
      <UrlFiltersSkeleton selects={SELECTS.length} />
      <Loader />
    </div>
  )
}

/*
Every account, for an admin to ban or unban. Anyone else gets the refusal in place of the filters
too, not under them
*/
export default function UsersPage({ searchParams }: PageProps<"/dashboard/users">) {
  return (
    <section className="flex flex-col gap-6">
      <Suspense fallback={<UsersPageSkeleton />}>
        <AdminOnly>
          <UsersList searchParams={searchParams} />
        </AdminOnly>
      </Suspense>
    </section>
  )
}

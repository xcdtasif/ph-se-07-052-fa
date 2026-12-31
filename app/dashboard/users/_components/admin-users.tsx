import { Users } from "lucide-react"
import type { ReactNode } from "react"

import { ApiError } from "@/components/shared/api-error"
import { ListEmptyState, noMatches } from "@/components/shared/empty-state"
import { ListCount, ListCountSkeleton } from "@/components/shared/list-count"
import { LoadingArea } from "@/components/shared/loading-area"
import { Pagination } from "@/components/shared/pagination"
import { SkeletonRows } from "@/components/shared/skeleton-rows"
import { TableFrame } from "@/components/shared/table-frame"
import { TableCell, TableRow } from "@/components/ui/table"
import { authFetch } from "@/lib/auth-fetch"
import { usersHref } from "@/lib/dashboard"
import { formatDateTime } from "@/lib/format"
import { pageTotals } from "@/lib/pagination"
import { ROLE_LABELS } from "@/lib/roles"
import type { AdminUser, UserRole } from "@/lib/types"

import { UserBanCells } from "./user-ban-cells"

const PAGE_SIZE = 10

type UserFilters = {
  search?: string
  role?: UserRole
  isBanned?: "true" | "false"
  sort?: string
}

/*
Fixed widths that fit each column's widest value ("Zone Manager 01", "01711000001", "Zone
Manager, Customer", "27 Sept 2026, 23:59", "Banned", the Unban icon); the email takes what's
left. Below 68rem the table scrolls sideways
*/
const COLUMNS = [
  { label: "Name", width: "w-40" },
  { label: "Email", width: undefined },
  { label: "Phone", width: "w-32" },
  { label: "Roles", width: "w-48" },
  { label: "Joined", width: "w-44" },
  { label: "Status", width: "w-24" },
  { label: "Actions", width: "w-24" },
]

function UsersFrame({ children }: { children: ReactNode }) {
  return (
    <TableFrame columns={COLUMNS} tableClassName="min-w-272">
      {children}
    </TableFrame>
  )
}

export function AdminUsersSkeleton() {
  return (
    <LoadingArea className="flex flex-col gap-6">
      <ListCountSkeleton />
      <UsersFrame>
        <SkeletonRows columns={COLUMNS} />
      </UsersFrame>
    </LoadingArea>
  )
}

// A job first, then a connection: "Technician, Customer"
const rolesOf = (user: AdminUser) =>
  [user.employee && ROLE_LABELS[user.employee.role], user.customer && "Customer"]
    .filter(Boolean)
    .join(", ") || "None"

// Every user, one page at a time
export async function AdminUsers({ page, filters }: { page: number; filters: UserFilters }) {
  const { search, role, isBanned, sort } = filters
  const query = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) })
  const [sortBy, sortOrder] = sort?.split("-") ?? []

  for (const [key, value] of Object.entries({ search, role, isBanned, sortBy, sortOrder })) {
    if (value) {
      query.set(key, value)
    }
  }

  const result = await authFetch<AdminUser[]>(`/admin/users?${query}`)

  if (!result.success) {
    return <ApiError error={result} />
  }

  const { data: users } = result
  const { total, totalPages } = pageTotals(result, PAGE_SIZE)
  const filtered = Boolean(search || role || isBanned)

  if (users.length === 0) {
    return (
      <ListEmptyState
        icon={Users}
        noun="users"
        total={total}
        firstPageHref={usersHref(filters)}
        filtered={filtered && noMatches("users", usersHref({ sort }))}
        empty={{ message: "No users yet." }}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <ListCount
        page={page}
        pageSize={PAGE_SIZE}
        shown={users.length}
        total={total}
        noun={["user", "users"]}
        clearHref={filtered && usersHref({ sort })}
        listId="users"
      />
      <UsersFrame>
        {users.map((user) => {
          const roles = rolesOf(user)

          return (
            <TableRow key={user.id} className="h-12">
              <TableCell className="font-medium" title={user.name}>
                {user.name}
              </TableCell>
              <TableCell title={user.email}>{user.email}</TableCell>
              <TableCell className="tabular-nums">{user.phone ?? "N/A"}</TableCell>
              <TableCell title={roles}>{roles}</TableCell>
              <TableCell className="text-muted-foreground tabular-nums">
                {formatDateTime(user.createdAt)}
              </TableCell>
              <UserBanCells user={user} />
            </TableRow>
          )
        })}
      </UsersFrame>
      <Pagination
        label="Users pagination"
        page={page}
        totalPages={totalPages}
        href={(target) => usersHref(filters, target)}
        scrollTo="users"
      />
    </div>
  )
}

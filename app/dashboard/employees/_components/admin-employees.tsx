import { UserCog, UserMinus } from "lucide-react"
import type { ReactNode } from "react"

import { ApiError } from "@/components/shared/api-error"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { ListEmptyState, noMatches } from "@/components/shared/empty-state"
import { ListCount, ListCountSkeleton } from "@/components/shared/list-count"
import { LoadingArea } from "@/components/shared/loading-area"
import { OutageStatusBadge } from "@/components/shared/outage-status-badge"
import { Pagination } from "@/components/shared/pagination"
import { RowActions } from "@/components/shared/row-actions"
import { SkeletonRows } from "@/components/shared/skeleton-rows"
import { TableFrame } from "@/components/shared/table-frame"
import { TableCell, TableRow } from "@/components/ui/table"
import { authFetch } from "@/lib/auth-fetch"
import { employeesHref } from "@/lib/dashboard"
import { formatDateTime } from "@/lib/format"
import { pageTotals } from "@/lib/pagination"
import { ROLE_LABELS } from "@/lib/roles"
import type { Employee, EmployeeRole } from "@/lib/types"

import { endEmploymentAction } from "../_actions/employee-actions"

const PAGE_SIZE = 10

/*
Fixed widths that fit each column's widest value ("Zone Manager 01", "Zone Manager", "Dhanmondi",
"27 Sept 2026, 23:59", "In progress", the Let go icon); the email takes what's left.
Below 65rem the table scrolls sideways
*/
const COLUMNS = [
  { label: "Name", width: "w-40" },
  { label: "Email", width: undefined },
  { label: "Role", width: "w-32" },
  { label: "Zone", width: "w-28" },
  { label: "Since", width: "w-44" },
  { label: "Active job", width: "w-32" },
  { label: "Actions", width: "w-24" },
]

function EmployeesFrame({ children }: { children: ReactNode }) {
  return (
    <TableFrame columns={COLUMNS} tableClassName="min-w-260">
      {children}
    </TableFrame>
  )
}

export function AdminEmployeesSkeleton() {
  return (
    <LoadingArea className="flex flex-col gap-6">
      <ListCountSkeleton />
      <EmployeesFrame>
        <SkeletonRows columns={COLUMNS} />
      </EmployeesFrame>
    </LoadingArea>
  )
}

/*
Every active employment, by name. An admin's can't be ended, so it has no button; a technician's
active job shows, since ending theirs waits until it's handed over or finished
*/
export async function AdminEmployees({
  page,
  search,
  role,
  zoneId,
}: {
  page: number
  search?: string
  role?: EmployeeRole
  zoneId?: string
}) {
  const filters = { search, role, zoneId }
  const query = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) })

  for (const [key, value] of Object.entries(filters)) {
    if (value) {
      query.set(key, value)
    }
  }

  const result = await authFetch<Employee[]>(`/employees?${query}`)

  if (!result.success) {
    return <ApiError error={result} />
  }

  const { data: employees } = result
  const { total, totalPages } = pageTotals(result, PAGE_SIZE)
  const filtered = Boolean(search || role || zoneId)

  if (employees.length === 0) {
    return (
      <ListEmptyState
        icon={UserCog}
        noun="employees"
        total={total}
        firstPageHref={employeesHref(filters)}
        filtered={filtered && noMatches("employees", employeesHref())}
        empty={{ message: "No employees yet." }}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <ListCount
        page={page}
        pageSize={PAGE_SIZE}
        shown={employees.length}
        total={total}
        noun={["employee", "employees"]}
        clearHref={filtered && employeesHref()}
        listId="employees"
      />
      <EmployeesFrame>
        {employees.map((employee) => (
          <TableRow key={employee.id} className="h-12">
            <TableCell className="font-medium" title={employee.user.name}>
              {employee.user.name}
            </TableCell>
            <TableCell title={employee.user.email}>{employee.user.email}</TableCell>
            <TableCell>{ROLE_LABELS[employee.role]}</TableCell>
            <TableCell>{employee.zone?.name ?? "N/A"}</TableCell>
            <TableCell className="text-muted-foreground tabular-nums">
              {formatDateTime(employee.createdAt)}
            </TableCell>
            <TableCell>
              {employee.activeJob ? (
                <OutageStatusBadge status={employee.activeJob.status} />
              ) : (
                <span className="text-muted-foreground">None</span>
              )}
            </TableCell>
            {/* The button's focus ring needs room past the cell */}
            <TableCell className="overflow-visible!">
              {employee.role === "ADMIN" ? null : (
                <RowActions label={`${employee.user.name}: actions`}>
                  <ConfirmDialog
                    trigger="Let go"
                    icon={<UserMinus />}
                    destructive
                    title="End employment?"
                    description="They stop working in their role, and keep their account and any connection."
                    submit="End employment"
                    action={endEmploymentAction.bind(null, employee.id)}
                  />
                </RowActions>
              )}
            </TableCell>
          </TableRow>
        ))}
      </EmployeesFrame>
      <Pagination
        label="Employees pagination"
        page={page}
        totalPages={totalPages}
        href={(target) => employeesHref(filters, target)}
        scrollTo="employees"
      />
    </div>
  )
}

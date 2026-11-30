"use client"

import { ShieldBan, ShieldCheck } from "lucide-react"
import { useOptimistic } from "react"

import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { PILL_COLORS } from "@/components/shared/pill-colors"
import { RowActions } from "@/components/shared/row-actions"
import { Badge } from "@/components/ui/badge"
import { TableCell } from "@/components/ui/table"
import type { AdminUser } from "@/lib/types"

import { setBannedAction } from "../_actions/user-actions"

/*
A user's Status and Actions cells. Confirming a ban or unban flips both at once, before the
backend answers (useOptimistic); the refreshed row then takes over, or on a refusal the row goes
back as it was and a toast says why. Admins can't be banned, so they have no button
*/
export function UserBanCells({
  user,
}: {
  user: Pick<AdminUser, "id" | "name" | "isBanned" | "employee">
}) {
  const [isBanned, setOptimisticBanned] = useOptimistic(user.isBanned)

  // One dialog in one place, so it keeps its transition while its text switches
  const dialog = isBanned
    ? {
        trigger: "Unban",
        title: "Unban user?",
        description: "They can log in again. Sessions the ban ended stay ended.",
      }
    : {
        trigger: "Ban",
        title: "Ban user?",
        description: "They're logged out everywhere and can't log in until they're unbanned.",
      }

  return (
    <>
      <TableCell>
        <Badge className={isBanned ? PILL_COLORS.red : PILL_COLORS.emerald}>
          {isBanned ? "Banned" : "Active"}
        </Badge>
      </TableCell>
      {/* The button's focus ring needs room past the cell */}
      <TableCell className="overflow-visible!">
        {user.employee?.role === "ADMIN" ? null : (
          <RowActions label={`${user.name}: actions`}>
            <ConfirmDialog
              {...dialog}
              icon={isBanned ? <ShieldCheck /> : <ShieldBan />}
              destructive={!isBanned}
              submit={dialog.trigger}
              action={setBannedAction.bind(null, user.id, !isBanned)}
              optimistic={() => setOptimisticBanned(!isBanned)}
            />
          </RowActions>
        )}
      </TableCell>
    </>
  )
}

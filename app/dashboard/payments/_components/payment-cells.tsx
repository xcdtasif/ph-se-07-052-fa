import { Download } from "lucide-react"

import { PaymentStatusBadge } from "@/components/shared/payment-status-badge"
import { ActionLink, RowActions } from "@/components/shared/row-actions"
import { TableCell } from "@/components/ui/table"
import { formatBdt } from "@/lib/format"
import type { Payment } from "@/lib/types"

/*
The last four cells of a payment's row, alike in both payments tables: amount, invoice number,
status, and once it's paid the invoice to download. A file, so a plain link the browser saves;
the payer's invoice route serves an admin too
*/
export function PaymentCells({
  payment,
}: {
  payment: Pick<Payment, "id" | "amount" | "invoiceNumber" | "status">
}) {
  return (
    <>
      <TableCell className="tabular-nums">{formatBdt(payment.amount)}</TableCell>
      <TableCell className="text-muted-foreground font-mono text-xs">
        {payment.invoiceNumber ?? "N/A"}
      </TableCell>
      <TableCell>
        <PaymentStatusBadge status={payment.status} />
      </TableCell>
      <TableCell>
        {payment.status === "COMPLETED" && (
          <RowActions label="Payment: actions">
            <ActionLink
              href={`/dashboard/payments/${payment.id}/invoice`}
              label="Invoice"
              icon={<Download />}
              download
            />
          </RowActions>
        )}
      </TableCell>
    </>
  )
}

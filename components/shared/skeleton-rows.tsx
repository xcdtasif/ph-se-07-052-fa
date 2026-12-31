import { TableCell, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"

import type { TableColumn } from "./table-frame"

// Uneven, so the rows read as text
const WIDTHS = ["w-4/5", "w-3/5", "w-11/12", "w-2/3"]

// What a column holds, as a shape: a status pill, an action's icon, or a line of text
const shapeOf = (label: string, row: number, column: number) => {
  if (label === "Status") {
    return "h-5 w-16 rounded-full"
  }

  if (label === "Actions") {
    return "size-4 rounded-sm"
  }

  return cn("h-3 rounded-sm", WIDTHS[(row + column) % WIDTHS.length])
}

/*
A list table's rows while they load, inside its own TableFrame, so the header, the columns and the
row height are the real ones
*/
export function SkeletonRows({
  columns,
  count = 6,
}: {
  columns: readonly TableColumn[]
  count?: number
}) {
  return Array.from({ length: count }, (_, row) => (
    <TableRow key={row} className="h-12 hover:bg-transparent">
      {columns.map(({ label }, column) => (
        <TableCell key={label}>
          <span className={cn("skeleton block", shapeOf(label, row, column))} />
        </TableCell>
      ))}
    </TableRow>
  ))
}

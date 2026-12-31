import type { ReactNode } from "react"

import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"

// A column's heading and fixed width; the one without a width takes what's left
export type TableColumn = { label: string; width: string | undefined }

/*
A list's table in a card, its header row on the muted fill and its columns fixed by `columns`.
`tableClassName` gives its min width, below which it scrolls sideways. Cells cut long text off
with an ellipsis, or with `wrap` grow to fit it, top-aligned
*/
export function TableFrame({
  columns,
  className,
  tableClassName,
  wrap = false,
  children,
}: {
  columns: readonly TableColumn[]
  className?: string
  tableClassName?: string
  wrap?: boolean
  children: ReactNode
}) {
  return (
    <div className={cn("bg-card overflow-hidden rounded-xl border", className)}>
      <Table
        className={cn(
          "table-fixed [&_td]:px-4 [&_th]:px-4",
          wrap ? "[&_td]:py-3 [&_td]:align-top" : "[&_td]:truncate",
          tableClassName,
        )}
      >
        <colgroup>
          {columns.map(({ label, width }) => (
            <col key={label} className={width} />
          ))}
        </colgroup>
        <TableHeader className="bg-muted [&_tr]:hover:bg-transparent">
          <TableRow>
            {columns.map(({ label }) => (
              <TableHead key={label}>{label}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>{children}</TableBody>
      </Table>
    </div>
  )
}

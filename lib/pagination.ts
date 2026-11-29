import type { ApiMeta } from "@/lib/api"

// A page number from the URL (e.g. `?page=`), 1 for anything that isn't a whole page above 1
export const parsePage = (value: string | string[] | undefined) => {
  const page = Number(value)

  return Number.isInteger(page) && page > 1 ? page : 1
}

// A list's full count (the page's own length if the API sent no count) and how many pages it fills
export const pageTotals = (
  { data, meta }: { data: unknown[]; meta?: ApiMeta },
  pageSize: number,
) => {
  const total = meta?.total ?? data.length

  return { total, totalPages: Math.max(1, Math.ceil(total / pageSize)) }
}

import { Network } from "lucide-react"
import type { Metadata } from "next"
import { Suspense } from "react"

import { AdminOnly } from "@/components/shared/admin-only"
import { ApiError } from "@/components/shared/api-error"
import { ClippedWords } from "@/components/shared/clipped-words"
import { EmptyState } from "@/components/shared/empty-state"
import { Loader } from "@/components/shared/loader"
import { authFetch } from "@/lib/auth-fetch"
import { FORM_COLUMN } from "@/lib/layout"
import type { Area, Feeder, Zone } from "@/lib/types"
import { cn } from "@/lib/utils"

import { GridDialog } from "./_components/grid-dialog"
import { GridRowActions } from "./_components/grid-row-actions"

export const metadata: Metadata = {
  title: "Grid",
}

// The largest page the backend gives; the grid has a few dozen areas at most
const AREA_LIMIT = 100

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`

const Code = ({ code }: { code: string }) => (
  <span className="text-muted-foreground font-mono text-xs">{code}</span>
)

/*
The whole grid, read uncached so a change shows at once: each zone with its feeders, each feeder
with its areas
*/
async function Grid() {
  const [zones, feeders, areas] = await Promise.all([
    authFetch<Zone[]>("/zones"),
    authFetch<Feeder[]>("/feeders"),
    authFetch<Area[]>(`/areas?limit=${AREA_LIMIT}`),
  ])

  if (!zones.success) {
    return <ApiError error={zones} />
  }

  if (!feeders.success) {
    return <ApiError error={feeders} />
  }

  if (!areas.success) {
    return <ApiError error={areas} />
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-muted-foreground">
          {plural(zones.data.length, "zone")}, {plural(feeders.data.length, "feeder")},{" "}
          {plural(areas.meta?.total ?? areas.data.length, "area")}
        </p>
        <GridDialog kind="zone" />
      </div>

      {zones.data.length === 0 && <EmptyState icon={Network} message="No zones yet." />}

      {zones.data.map((zone) => {
        const zoneFeeders = feeders.data.filter((feeder) => feeder.zoneId === zone.id)

        return (
          <section
            key={zone.id}
            aria-labelledby={`zone-${zone.id}`}
            className="bg-card overflow-hidden rounded-xl border"
          >
            <header className="bg-muted flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
              <h2 id={`zone-${zone.id}`} className="flex items-baseline gap-2 font-semibold">
                {zone.name} <Code code={zone.code} />
              </h2>
              <div className="ml-auto">
                <GridRowActions kind="zone" item={zone} />
              </div>
            </header>

            {zoneFeeders.length === 0 && (
              <p className="text-muted-foreground px-4 py-3 text-sm">No feeders yet.</p>
            )}

            {zoneFeeders.map((feeder) => {
              const feederAreas = areas.data.filter((area) => area.feeder.id === feeder.id)

              return (
                <div key={feeder.id} className="border-t">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
                    <h3 className="flex items-baseline gap-2 text-sm font-semibold">
                      {feeder.name} <Code code={feeder.code} />
                    </h3>
                    <div className="ml-auto">
                      <GridRowActions kind="feeder" item={feeder} />
                    </div>
                  </div>

                  <ul className="pb-2">
                    {feederAreas.length === 0 && (
                      <li className="text-muted-foreground px-4 py-2 text-sm">No areas yet.</li>
                    )}
                    {feederAreas.map((area) => (
                      <li
                        key={area.id}
                        className="hover:bg-muted/50 flex items-center gap-4 px-4 py-1.5 text-sm"
                      >
                        <span className="truncate" title={area.name}>
                          <ClippedWords text={area.name} />
                        </span>
                        <div className="ml-auto shrink-0">
                          <GridRowActions kind="area" item={area} />
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </section>
        )
      })}
    </div>
  )
}

/*
The company's network, for an admin to add, rename, recode or delete its zones, feeders and areas.
The grid is public, so anyone else gets the refusal the admin endpoints would give
*/
export default function GridPage() {
  return (
    <section className={cn(FORM_COLUMN, "flex flex-col gap-6")}>
      <Suspense fallback={<Loader />}>
        <AdminOnly>
          <Grid />
        </AdminOnly>
      </Suspense>
    </section>
  )
}

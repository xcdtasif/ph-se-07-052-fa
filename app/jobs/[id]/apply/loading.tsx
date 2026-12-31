import { ApplySkeleton } from "./_components/apply-skeleton"

/*
On the way to applying until the page's shell arrives. The back link needs the job's id, which a
loading file isn't given, so its row stays empty, as in the page's own fallback; then the first
step's skeleton
*/
export default function ApplyLoading() {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6">
      <div className="h-8" />
      <ApplySkeleton />
    </div>
  )
}

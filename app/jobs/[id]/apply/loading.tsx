import { Loader } from "@/components/shared/loader"

/*
On the way to applying until the page's shell arrives. The back link needs the job's id, which a
loading file isn't given, so its row stays empty, as in the page's own fallback; then the loader,
as the step shown depends on where the applicant is
*/
export default function ApplyLoading() {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-8">
      <div className="h-8" />
      <Loader />
    </div>
  )
}

import { Loader } from "@/components/shared/loader"
import { PageHeader } from "@/components/shared/page-header"

/*
On the way to a job until its shell arrives: the back link, then the loader its page streams (the
title and description vary in length, so there's no skeleton to match them)
*/
export default function JobLoading() {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-8">
      <PageHeader back={{ href: "/jobs", label: "All jobs" }} />
      <Loader />
    </div>
  )
}

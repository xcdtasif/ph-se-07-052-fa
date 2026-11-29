import "server-only"
import { cacheLife, cacheTag } from "next/cache"

import { apiFetch } from "@/lib/api"
import type { ServiceFee } from "@/lib/types"

// The cached fees' tag: the admin fee action expires it, so a change shows at once
export const SERVICE_FEES_TAG = "service-fees"

// The fee for each paid request type; public and rarely changed, so it's kept for minutes
export const getServiceFees = async () => {
  "use cache"
  cacheLife("minutes")
  cacheTag(SERVICE_FEES_TAG)

  return apiFetch<ServiceFee[]>("/service-fees")
}

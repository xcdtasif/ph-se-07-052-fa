import "server-only"
import { cacheLife } from "next/cache"

import { apiFetch } from "@/lib/api"
import type { JobPosting } from "@/lib/types"

/*
Public reads, kept for seconds like outages: the backend caches them too and drops its copy on
every change, so a reload soon shows a closed posting or a new one
*/
export const getOpenJobPostings = async () => {
  "use cache"
  cacheLife("seconds")

  return apiFetch<JobPosting[]>("/job-postings?status=OPEN&sortBy=deadline&sortOrder=asc&limit=50")
}

// One page of postings for the jobs page's filters, as the backend's query string
export const getJobPostings = async (query: string) => {
  "use cache"
  cacheLife("seconds")

  return apiFetch<JobPosting[]>(`/job-postings?${query}`)
}

// 404 for a missing or deleted posting, 400 for a malformed id
export const getJobPosting = async (id: string) => {
  "use cache"
  cacheLife("seconds")

  return apiFetch<JobPosting>(`/job-postings/${encodeURIComponent(id)}`)
}

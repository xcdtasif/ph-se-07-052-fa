// The application's status page, where its emails link and Stripe returns after paying
export const applicationStatusHref = (statusToken: string) =>
  `/applications/status/${encodeURIComponent(statusToken)}`

// A posting's applications on the backend, where the apply steps send their requests
export const applicationsPath = (jobPostingId: string) =>
  `/job-postings/${encodeURIComponent(jobPostingId)}/applications`

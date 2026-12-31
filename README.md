# GridLine Frontend

Web app for GridLine, a power distribution company. Anyone can read their area's load shedding
schedule and follow outages until the power is back. Customers request connections and report
outages, technicians fix them, Zone Managers run their zone, and admins run the company and its
hiring. Built with Next.js on the [GridLine API](https://github.com/xcdtasif/ph-se-07-052-ba).

| Link         | URL                                                            |
| ------------ | -------------------------------------------------------------- |
| Live site    | <https://ph-se-07-052-fa.vercel.app>                           |
| Live API     | <https://ph-se-07-052-ba.vercel.app>                           |
| API docs     | <https://documenter.getpostman.com/view/55697110/2sBYPzXBYC>   |
| Backend repo | [ph-se-07-052-ba](https://github.com/xcdtasif/ph-se-07-052-ba) |

## Demo Accounts

The login page has a one-click button for each role, which logs in and opens that role's
dashboard. Each account has seeded data for every feature of its role.

| Role         | Email                       | Try first                                     |
| ------------ | --------------------------- | --------------------------------------------- |
| Customer     | `customer01@example.com`    | Report an outage, then follow its status      |
| Technician   | `technician01@example.com`  | Start and restore an assigned outage          |
| Zone Manager | `zonemanager01@example.com` | Confirm a pending report, assign a technician |
| Admin        | `admin01@example.com`       | Analytics, then ban a user or review hiring   |

The sample accounts share the password `1a2s3d4f`. The admin's password is in the submission.
Card payments run in Stripe test mode: use `4242 4242 4242 4242` with any future date and CVC.

## Pages

| Who          | Pages                                                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| Everyone     | Home, Schedules (`/schedules`), Outages and each outage's status page, Jobs and each posting, About, Services & fees, FAQ              |
| Visitors     | Log in (with demo buttons), Sign up with an email code, Forgot password; apply for a job after confirming an email code                |
| Any user     | Dashboard, Account (details, password), Connection (request, pay, cancel), Applications, Payments with invoices, Stripe success/cancel |
| Customer     | Outage reports (report for their own area, follow the outage)                                                                          |
| Technician   | Assigned outages: start work, restore power with the cause                                                                             |
| Zone Manager | Outage reports (confirm or dismiss), Outages (assign a technician), Service requests, Customers, Schedules, Analytics                  |
| Admin        | Analytics, Users (ban), Employees, Job postings and applications, Service fees, Grid (zones, feeders, areas), Payments, Audit log      |

Plus a custom 404, error boundaries for the app and the dashboard, and an application status page
reached from the emailed link.

## How It Works

- **Server Components by default.** Pages fetch on the server; `"use client"` is kept to forms,
  dialogs, filters and other interactive parts. With Cache Components on, each page's static
  shell is sent at once and its data streams in behind a placeholder: a skeleton of the same size
  where the layout is fixed, so nothing moves when it arrives, or a loading indicator where the
  layout depends on the data.
- **Session.** Logging in runs a server action that keeps the tokens in httpOnly cookies, so
  browser JavaScript never sees them. `proxy.ts` refreshes an expired access token, sends
  logged-out users to log in, and keeps each role to its own dashboard pages; the backend still
  checks every request. A server action is never redirected, so a session that ended mid-page
  shows as an error message instead of a crash.
- **Data.** `lib/api.ts` calls the backend and always resolves to its `{ success, message, data }`
  envelope. Public data (zones, areas, fees, job postings, outages) is cached with `"use cache"`
  and tagged, so an admin's change expires it at once. Per-user data is fetched fresh. The
  session is shared with client components through a React context.
- **URL state.** Every filter, search, sort, status and page lives in the query string, so any
  view can be bookmarked or shared. Typing in a search box waits for a pause
  (`useDebouncedCallback`).
- **Dashboard.** Every role shares one layout: a row of tabs (Overview, then that side's pages)
  above each dashboard page, scrolling sideways on a phone. Staff switch between their Work and
  Personal sides with one button, remembered in a cookie. Each overview opens with **Needs you**:
  one short line per thing waiting on that user (a fee to pay, reports to review, an outage to
  start, days of tentative slots to confirm), each linking to where it's done.
- **Load shedding timeline.** From tablet width a schedule is drawn as 24-hour tracks, one per
  feeder or day: tentative slots hatched amber, confirmed solid blue, cancelled faded and struck,
  overnight slots split at midnight, each block named for screen readers. A Zone Manager edits
  or cancels a slot from its block, and a change refused for overlapping outlines the slot it
  clashes with. Phones get a list per day. `/schedules` keeps the last area picked in a cookie,
  so the server opens the page on it.
- **Forms.** TanStack Form with Zod schemas that mirror the backend's rules, errors shown as you
  type, and the server's field errors mapped back onto the fields. Signup and applying for a job
  are multi-step: details, then an emailed code.
- **CV upload.** The PDF's first page is drawn with pdf.js before sending, and the upload shows
  its progress, then goes to Cloudinary through the backend.
- **Feedback.** Actions report with toasts (Sonner); a page whose data fails to load shows the
  error in place with a retry button. Banning a user updates the row at once with `useOptimistic`
  and rolls back if the backend refuses.
- **Payments.** Stripe Checkout for connection fees and job application fees; the success page
  waits for the backend's webhook to mark the payment completed.

## Tech Stack

| Area          | Tools                                                |
| ------------- | ---------------------------------------------------- |
| Framework     | Next.js 16 (App Router, Cache Components), React 19  |
| Language      | TypeScript (strict)                                  |
| UI            | Tailwind CSS 4, shadcn/ui on Base UI, Lucide icons   |
| Forms         | TanStack Form, Zod                                   |
| Charts        | Recharts                                             |
| Notifications | Sonner                                               |
| Auth          | Email/password, Google sign-in, Cloudflare Turnstile |
| Other         | pdf.js (CV preview), next-themes (light and dark)    |
| Quality       | oxlint, oxfmt                                        |
| Deployment    | Vercel                                               |

## Getting Started

### Requirements

- Node.js 24 and pnpm
- The [GridLine API](https://github.com/xcdtasif/ph-se-07-052-ba) running locally, or the
  [live API](https://ph-se-07-052-ba.vercel.app)

### Setup

```bash
pnpm install
cp .env.example .env.local   # then fill in the values below
pnpm dev                     # http://localhost:3000
```

### Environment Variables

| Variable                         | What it is                                                                 |
| -------------------------------- | -------------------------------------------------------------------------- |
| `API_URL`                        | The backend's base URL, ending in `/api/v1`                                |
| `FRONTEND_SECRET`                | Shared with the backend, so it trusts the visitor IP this server passes on |
| `DEMO_ADMIN_EMAIL`               | Admin 01's email, for the admin demo button                                |
| `DEMO_ADMIN_PASSWORD`            | Admin 01's password                                                        |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Cloudflare Turnstile site key (`1x00000000000000000000AA` always passes)   |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID`   | Google OAuth client ID; add this app's URL to its authorised origins       |

### Scripts

| Script             | What it does                                                 |
| ------------------ | ------------------------------------------------------------ |
| `pnpm dev`         | Start the dev server                                         |
| `pnpm build`       | Clear `.next` and build                                      |
| `pnpm start`       | Run the built app                                            |
| `pnpm fmt`         | Format the code                                              |
| `pnpm lint`        | Lint the code and apply fixes                                |
| `pnpm vc:env-sync` | Replace the Vercel project's env vars with `.env.production` |

## API Integration

[API_INTEGRATION.md](API_INTEGRATION.md) explains how the frontend calls the backend, and lists
every endpoint with the route, component and Server Action that use it.

## Project Structure

```text
app/                 Routes; each keeps its own _components, _actions and _schemas
  (auth)/            Log in, sign up, forgot password
  dashboard/         Every role's dashboard pages
components/shared/   Reusable pieces: status badges, filters, pagination, empty states, dialogs
components/ui/       shadcn/ui components
hooks/               Custom hooks
lib/                 API client, cached fetches, formatting, types matching the API
scripts/             Vercel env sync
proxy.ts             Session refresh and route protection
```

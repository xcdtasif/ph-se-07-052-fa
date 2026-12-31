# API Integration

How the frontend talks to the [GridLine API](https://ph-se-07-052-ba.vercel.app/api/v1), and which
component calls which endpoint. The backend's endpoints are documented in its
[API Docs](https://github.com/xcdtasif/ph-se-07-052-ba/tree/main/docs/api-docs). `API_URL` ends in
`/api/v1`, so the endpoints below leave it out.

## How Requests Are Made

| Piece                 | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `lib/api.ts`          | `apiFetch` calls `API_URL` and returns `{ success, statusCode, message, data, meta }`. A network failure becomes a result with status `0` instead of a thrown error, so every caller handles it                                                                                                                                                                                                                                                                    |
| `lib/auth-fetch.ts`   | `authFetch` forwards the `accessToken` cookie to the backend. Without one it answers `401` itself. `getCurrentUser` is `GET /users/me`                                                                                                                                                                                                                                                                                                                             |
| `lib/auth-cookies.ts` | Keeps the tokens the backend returns as `httpOnly` cookies on this site, and reads the employee role from the access token                                                                                                                                                                                                                                                                                                                                         |
| `proxy.ts`            | Runs before every page. Sends logged-out visitors from `/dashboard` and `/account` to the login page, and refreshes an expired token with `POST /auth/refresh-token`. Keeps each role to its own dashboard pages by the role in the access token, checked with `GET /users/me` before turning anyone away. On `/login` and `/signup` it confirms the token with `GET /users/me`, so a deleted or banned user isn't locked out. Server actions are never redirected |
| Server Components     | Read data on the server with `apiFetch` (public, cached and tagged) or `authFetch` (per user, inside `<Suspense>`)                                                                                                                                                                                                                                                                                                                                                 |
| Server Actions        | Every write. Forms show field errors inline and the backend's message as a toast                                                                                                                                                                                                                                                                                                                                                                                   |
| Route handlers        | The CV upload (`/jobs/[id]/apply/submit`), so the form can show its progress, and the invoice download (`/dashboard/payments/[id]/invoice`), so the PDF comes with the session                                                                                                                                                                                                                                                                                     |

A failed read shows `ApiError` (`components/shared/api-error.tsx`) in place of the list: the
backend's message and a Try again button, Log in again when the session is gone (`401`), or Log out
when the account isn't allowed (`403`, e.g. banned).

## Public

| Feature                 | Route           | Component                                                   | Action | Endpoint                                                                      |
| ----------------------- | --------------- | ----------------------------------------------------------- | ------ | ----------------------------------------------------------------------------- |
| Navbar session          | every page      | `app/layout.tsx` via `getSession`                           | x      | `GET /users/me`                                                               |
| What's off now          | `/`             | `right-now.tsx` via `getActiveOutages`                      | x      | `GET /outages?status=…&limit=50`                                              |
| Your area's status      | `/`             | `area-status.tsx`                                           | x      | `GET /areas?limit=100`, `GET /schedules?areaId=…&from=…&to=…`, `GET /outages` |
| Open jobs               | `/`             | `app/page.tsx` via `getOpenJobPostings`                     | x      | `GET /job-postings?status=OPEN&sortBy=deadline&sortOrder=asc&limit=50`        |
| Employee hero, figures  | `/`             | `app/page.tsx`, `role-overviews.tsx`                        | x      | `GET /users/me`, `GET /zones`, then the role's overview calls below           |
| Area schedule           | `/schedules`    | `app/schedules/page.tsx`                                    | x      | `GET /areas?limit=100`, `GET /schedules?areaId=…` and `?zoneId=…&from=…&to=…` |
| Outage list and filters | `/outages`      | `app/outages/page.tsx` via `getOutages`, `getZones`         | x      | `GET /outages?…`, `GET /zones`                                                |
| Outage status           | `/outages/[id]` | `app/outages/[id]/page.tsx` via `getOutage`                 | x      | `GET /outages/:id`                                                            |
| Job list and filters    | `/jobs`         | `app/jobs/(list)/page.tsx` via `getJobPostings`, `getZones` | x      | `GET /job-postings?…`, `GET /zones`                                           |
| Job details             | `/jobs/[id]`    | `app/jobs/[id]/(job)/page.tsx` via `getJobPosting`          | x      | `GET /job-postings/:id`                                                       |
| Your application for it | `/jobs/[id]`    | `apply-action.tsx`                                          | x      | `GET /users/me`, `GET /applications/me?jobPostingId=…&limit=1`                |
| Service fees            | `/services`     | `app/services/page.tsx` via `getServiceFees`                | x      | `GET /service-fees`                                                           |

The fetchers live in `lib/`: `getOutage`, `getOutages` and `getActiveOutages` in `outages.ts`,
`getJobPostings`, `getOpenJobPostings` and `getJobPosting` in `jobs.ts`, `getZones` and
`getAreas` in `grid.ts`, `getServiceFees` in `service-fees.ts`. About and FAQ make no call.

## Auth and Account

| Feature           | Route                                    | Component                            | Action                 | Endpoint                      |
| ----------------- | ---------------------------------------- | ------------------------------------ | ---------------------- | ----------------------------- |
| Sign up           | `/signup`                                | `signup-flow.tsx`                    | `signupAction`         | `POST /auth/register`         |
| Confirm the email | `/signup`                                | `signup-flow.tsx`                    | `verifyEmailAction`    | `POST /auth/verify-email`     |
| Log in            | `/login`                                 | `login-form.tsx`                     | `loginAction`          | `POST /auth/login`            |
| Demo log in       | `/login`                                 | `demo-login.tsx`                     | `demoLoginAction`      | `POST /auth/login`            |
| Google sign-in    | `/login`, `/signup`                      | `google-login.tsx`                   | `googleLoginAction`    | `POST /auth/google`           |
| Send a reset code | `/forgot-password`                       | `reset-password-flow.tsx`            | `forgotPasswordAction` | `POST /auth/forgot-password`  |
| Set a password    | `/forgot-password`                       | `reset-password-flow.tsx`            | `resetPasswordAction`  | `POST /auth/reset-password`   |
| Log out           | every page (navbar)                      | `logout-button.tsx`, `api-error.tsx` | `logoutAction`         | `POST /auth/logout`           |
| Log in again      | any failed read                          | `api-error.tsx`                      | `loginAgainAction`     | x                             |
| Session refresh   | every page                               | `proxy.ts`                           | x                      | `POST /auth/refresh-token`    |
| Session check     | `/login`, `/signup`, another role's page | `proxy.ts`                           | x                      | `GET /users/me`               |
| Account           | `/account`                               | `app/account/page.tsx`               | x                      | `GET /users/me`               |
| Edit details      | `/account`                               | `details-form.tsx`                   | `updateDetailsAction`  | `PATCH /users/me`             |
| Change password   | `/account`                               | `password-form.tsx`                  | `changePasswordAction` | `PATCH /auth/change-password` |

Log in again deletes the token cookies on this site and calls no endpoint: the backend has
already refused the session. Resetting a password also deletes them, since the backend ends
every session.

## Applying for a Job

| Feature              | Route                                                     | Component                              | Action                  | Endpoint                                                                           |
| -------------------- | --------------------------------------------------------- | -------------------------------------- | ----------------------- | ---------------------------------------------------------------------------------- |
| Apply page           | `/jobs/[id]/apply`                                        | `app/jobs/[id]/apply/page.tsx`         | x                       | `GET /job-postings/:id`, `GET /users/me`, `GET /applications/me?jobPostingId=…`    |
| Email a code         | `/jobs/[id]/apply`                                        | `apply-flow.tsx`                       | `sendApplyCodeAction`   | `POST /job-postings/:id/applications/otp`                                          |
| Confirm the code     | `/jobs/[id]/apply`                                        | `apply-flow.tsx`                       | `verifyApplyCodeAction` | `POST /job-postings/:id/applications/verify`                                       |
| Send the application | `/jobs/[id]/apply`                                        | `apply-flow.tsx` via `submit/route.ts` | `submitApplication`     | `POST /job-postings/:id/applications`, then `POST /applications/status/:token/pay` |
| Status page          | `/applications/status/[token]`                            | `applications/status/[token]/page.tsx` | x                       | `GET /applications/status/:token`                                                  |
| Pay the fee          | `/applications/status/[token]`, `/dashboard/applications` | `pay-application-button.tsx`           | `payApplicationAction`  | `POST /applications/status/:token/pay`                                             |

A visitor's code returns a token that carries the confirmed email to the submit; a logged-in
user skips the code and sends their session instead. The submit opens Stripe Checkout at once,
or the status page if that fails.

## Personal (Every User)

| Feature                      | Route                     | Component                                       | Action                 | Endpoint                                                                                       |
| ---------------------------- | ------------------------- | ----------------------------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------- |
| Dashboard figures            | `/dashboard`              | `role-overviews.tsx`                            | x                      | `GET /applications/me?status=…`, `/outage-reports/me?status=…`, `/service-requests/me?limit=1` |
| Connection                   | `/dashboard/connection`   | `connection/page.tsx`                           | x                      | `GET /users/me`, `GET /service-requests/me?limit=1`, `GET /service-fees`, `GET /areas`         |
| Request history              | `/dashboard/connection`   | `request-history.tsx`                           | x                      | `GET /service-requests/me?…`                                                                   |
| Request a service            | `/dashboard/connection`   | `request-forms.tsx`                             | `requestServiceAction` | `POST /service-requests`                                                                       |
| Cancel a request             | `/dashboard/connection`   | `request-forms.tsx`                             | `cancelRequestAction`  | `PATCH /service-requests/:id/cancel`                                                           |
| Pay a request's fee (Stripe) | `/dashboard/connection`   | `request-forms.tsx`                             | `payRequestAction`     | `POST /service-requests/:id/pay`                                                               |
| Reports list                 | `/dashboard/reports`      | `my-reports.tsx`                                | x                      | `GET /outage-reports/me?…`                                                                     |
| Report an outage             | `/dashboard/reports`      | `report-dialog.tsx`                             | `reportOutageAction`   | `POST /outage-reports`                                                                         |
| Applications list            | `/dashboard/applications` | `my-applications.tsx`                           | x                      | `GET /applications/me?…`                                                                       |
| Payments table               | `/dashboard/payments`     | `my-payments.tsx`                               | x                      | `GET /payments/me?…`                                                                           |
| Invoice download             | `/dashboard/payments`     | `payment-cells.tsx` via `[id]/invoice/route.ts` | x                      | `GET /payments/:id/invoice`                                                                    |
| Payment result               | `/payments/success`       | `app/payments/success/page.tsx`                 | x                      | `GET /payments/me?sessionId=…&limit=1`                                                         |

`/payments/cancel` makes no call: Stripe sends the payer back there, and the request or
application stays unpaid, ready to pay again. Admins have no personal side, so
`(personal)/layout.tsx` sends them to their dashboard.

## Technician

| Feature           | Route                 | Component                  | Action                     | Endpoint                         |
| ----------------- | --------------------- | -------------------------- | -------------------------- | -------------------------------- |
| Dashboard figures | `/dashboard`          | `role-overviews.tsx`       | x                          | `GET /outages/assigned?status=…` |
| Assigned outages  | `/dashboard/assigned` | `assigned-outages.tsx`     | x                          | `GET /outages/assigned?…`        |
| Start, restore    | `/dashboard/assigned` | `outage-status-dialog.tsx` | `updateOutageStatusAction` | `PATCH /outages/:id/status`      |

## Zone Manager

| Feature              | Route                     | Component                                       | Action                                        | Endpoint                                                                                                          |
| -------------------- | ------------------------- | ----------------------------------------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Dashboard figures    | `/dashboard`              | `role-overviews.tsx`                            | x                                             | `GET /outages?zoneId=…&status=…`, `/outage-reports?status=…`, `/service-requests?status=…`, `/schedules?zoneId=…` |
| Zone reports         | `/dashboard/zone-reports` | `zone-reports.tsx`                              | x                                             | `GET /outage-reports?…`                                                                                           |
| Confirm from reports | `/dashboard/zone-reports` | `triage-dialogs.tsx`                            | `confirmOutageAction`                         | `POST /outages`                                                                                                   |
| Dismiss a report     | `/dashboard/zone-reports` | `triage-dialogs.tsx`                            | `dismissReportAction`                         | `PATCH /outage-reports/:id/dismiss`                                                                               |
| Zone outages         | `/dashboard/zone-outages` | `zone-outages.tsx`                              | x                                             | `GET /outages/zone?…`, `GET /employees?role=TECHNICIAN&limit=50`                                                  |
| Confirm across areas | `/dashboard/zone-outages` | `zone-outages.tsx`, `confirm-outage-dialog.tsx` | `confirmAreasOutageAction`                    | `GET /areas`, `GET /outages?zoneId=…&status=…&limit=50`, then `POST /outages`                                     |
| Assign a technician  | `/dashboard/zone-outages` | `assign-dialog.tsx`                             | `assignTechnicianAction`                      | `PATCH /outages/:id/assign`                                                                                       |
| Service requests     | `/dashboard/requests`     | `zone-requests.tsx`                             | x                                             | `GET /service-requests?…`                                                                                         |
| Approve, reject      | `/dashboard/requests`     | `review-dialogs.tsx`                            | `approveRequestAction`, `rejectRequestAction` | `PATCH /service-requests/:id/approve`, `/service-requests/:id/reject`                                             |
| Customers            | `/dashboard/customers`    | `zone-customers.tsx`                            | x                                             | `GET /customers?…`, `GET /areas`                                                                                  |
| Correct an address   | `/dashboard/customers`    | `customer-dialogs.tsx`                          | `correctAddressAction`                        | `PATCH /customers/:id/address`                                                                                    |
| Disconnect           | `/dashboard/customers`    | `customer-dialogs.tsx`                          | `disconnectCustomerAction`                    | `PATCH /customers/:id/disconnect`                                                                                 |
| Week schedule        | `/dashboard/schedule`     | `zone-schedule.tsx`                             | x                                             | `GET /schedules?zoneId=…&from=…&to=…`, `GET /feeders?zoneId=…`                                                    |
| Add a slot           | `/dashboard/schedule`     | `slot-dialogs.tsx`                              | `createSlotAction`                            | `POST /schedules`                                                                                                 |
| Move a slot          | `/dashboard/schedule`     | `slot-dialogs.tsx`                              | `updateSlotAction`                            | `PATCH /schedules/:id`                                                                                            |
| Cancel a slot        | `/dashboard/schedule`     | `slot-dialogs.tsx`                              | `cancelSlotAction`                            | `PATCH /schedules/:id/cancel`                                                                                     |
| Confirm a day        | `/dashboard/schedule`     | `slot-dialogs.tsx`                              | `confirmDayAction`                            | `POST /schedules/confirm`                                                                                         |
| Outage analytics     | `/dashboard/analytics`    | `outage-analytics.tsx`                          | x                                             | `GET /analytics/outages?…`                                                                                        |

The backend scopes every zone list to the Zone Manager's own zone, so the frontend sends no
zone id for reports, requests, customers or `/outages/zone`.

## Admin

| Feature                  | Route                           | Component                                | Action                    | Endpoint                                                        |
| ------------------------ | ------------------------------- | ---------------------------------------- | ------------------------- | --------------------------------------------------------------- |
| Dashboard figures        | `/dashboard`                    | `role-overviews.tsx`                     | x                         | `GET /admin/stats`                                              |
| Users table              | `/dashboard/users`              | `admin-users.tsx`                        | x                         | `GET /admin/users?…`                                            |
| Ban or unban a user      | `/dashboard/users`              | `user-ban-cells.tsx`                     | `setBannedAction`         | `PATCH /admin/users/:id/ban`                                    |
| Employees table          | `/dashboard/employees`          | `admin-employees.tsx`                    | x                         | `GET /employees?…`, `GET /zones`                                |
| End employment           | `/dashboard/employees`          | `admin-employees.tsx`                    | `endEmploymentAction`     | `DELETE /employees/:id`                                         |
| Job postings table       | `/dashboard/postings`           | `admin-postings.tsx`                     | x                         | `GET /job-postings?…`, `GET /job-postings/to-review`            |
| Close or reopen          | `/dashboard/postings`           | `admin-postings.tsx`                     | `setPostingStatusAction`  | `PATCH /job-postings/:id`                                       |
| Delete a posting         | `/dashboard/postings`           | `admin-postings.tsx`                     | `deletePostingAction`     | `DELETE /job-postings/:id`                                      |
| Add a posting            | `/dashboard/postings/new`       | `posting-form.tsx`                       | `savePostingAction`       | `GET /zones`, `POST /job-postings`                              |
| Edit a posting           | `/dashboard/postings/[id]/edit` | `[id]/edit/page.tsx`, `posting-form.tsx` | `savePostingAction`       | `GET /job-postings/:id`, `PATCH /job-postings/:id`              |
| A posting's applications | `/dashboard/postings/[id]`      | `posting-applications.tsx`               | x                         | `GET /job-postings/:id`, `GET /job-postings/:id/applications?…` |
| Review an application    | `/dashboard/postings/[id]`      | `posting-applications.tsx`               | `reviewApplicationAction` | `PATCH /applications/:id/status`                                |
| Service fees             | `/dashboard/fees`               | `app/dashboard/fees/page.tsx`            | x                         | `GET /service-fees`                                             |
| Edit a fee               | `/dashboard/fees`               | `fee-dialog.tsx`                         | `updateFeeAction`         | `PATCH /service-fees/:type`                                     |
| Grid                     | `/dashboard/grid`               | `app/dashboard/grid/page.tsx`            | x                         | `GET /zones`, `GET /feeders`, `GET /areas?limit=100`            |
| Add or rename            | `/dashboard/grid`               | `grid-dialog.tsx`                        | `saveGridAction`          | `POST /zones`, `/feeders`, `/areas`, or `PATCH` them at `/:id`  |
| Delete                   | `/dashboard/grid`               | `grid-row-actions.tsx`                   | `deleteGridAction`        | `DELETE /zones/:id`, `/feeders/:id`, `/areas/:id`               |
| Payments table           | `/dashboard/payments`           | `admin-payments.tsx`                     | x                         | `GET /admin/payments?…`                                         |
| Audit log                | `/dashboard/logs`               | `audit-logs.tsx`                         | x                         | `GET /admin/audit-logs?…`                                       |
| Outage analytics         | `/dashboard/analytics`          | `outage-analytics.tsx`                   | x                         | `GET /analytics/outages?…`, `GET /zones`                        |

A change to zones, feeders, areas or fees expires the cached public reads (`GRID_TAG`,
`SERVICE_FEES_TAG`), so the public pages show it at once.

## Endpoints Not Called

| Endpoint               | Why                                |
| ---------------------- | ---------------------------------- |
| `POST /stripe/webhook` | Called by Stripe, not the frontend |

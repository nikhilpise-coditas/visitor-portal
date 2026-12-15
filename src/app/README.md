# `src/app/` — Routes (pages + API)

Next.js App Router: **the folder path is the URL**. `page.tsx` = a screen, `route.ts` = an API endpoint, `layout.tsx` = shared wrapper.

## Pages

| URL | File | Who | Purpose |
|---|---|---|---|
| `/` | `page.tsx` | all | Redirects to `/dashboard` or `/login` |
| `/login` | `login/page.tsx` | public | Sign-in |
| `/dashboard?date=YYYY-MM-DD` | `(portal)/dashboard/page.tsx` | all | Day view |
| `/calendar` | `(portal)/calendar/page.tsx` | all | Month calendar |
| `/interviews/new` | `(portal)/interviews/new/page.tsx` | HR, Admin | Schedule interview |
| `/interviews/:id` | `(portal)/interviews/[id]/page.tsx` | all | Visit details, gate entry, Photo ID (Security/Admin) |
| `/interviews/:id/edit` | `(portal)/interviews/[id]/edit/page.tsx` | HR, Admin | Edit visit |
| `/admin/users` | `(portal)/admin/users/page.tsx` | Admin | User management |
| `/admin/audit` | `(portal)/admin/audit/page.tsx` | Admin | Activity log |
| `/account` | `(portal)/account/page.tsx` | all | Change own password |

`(portal)` is a *route group* (the brackets are not part of the URL). Its `layout.tsx` checks the session (redirects to `/login`) and draws the sidebar. Each page also calls `requirePageUser("<permission>")` so a role without access is redirected.

Pages are thin server components: they check access, then render a client component from `src/components/`.

## API (`api/`)

All endpoints return JSON; errors look like `{ "error": "message", "fields": { "field": "message" } }`.
Every handler is wrapped in `withAuth(permission, ...)` from `src/lib/api.ts` (login + role check + CSRF check).

| Method & path | Permission | Purpose |
|---|---|---|
| `POST /api/auth/login` | public | Sign in (sets cookie) |
| `POST /api/auth/logout` | public | Sign out |
| `GET /api/auth/me` | signed in | Current user + permissions |
| `POST /api/auth/password` | signed in | Change own password |
| `GET /api/interviews?from&to` | interview:view | List visits (max 62 days) |
| `POST /api/interviews` | interview:create | Schedule |
| `GET / PATCH / DELETE /api/interviews/:id` | view / update / delete | Read / edit / hard delete |
| `POST /api/interviews/:id/cancel` | interview:cancel | Cancel |
| `POST /api/interviews/:id/check-in` | visit:check | Check in |
| `POST /api/interviews/:id/check-out` | visit:check | Check out |
| `GET / POST /api/interviews/:id/documents` | document:view / upload | List / upload (multipart `kind` + `file`) |
| `GET / DELETE /api/interviews/:id/documents/:docId` | document:view / delete | View-download / remove |
| `GET /api/calendar?from&to` | interview:view | Counts per day & status |
| `GET / POST /api/users` | user:manage | List / add users |
| `PATCH /api/users/:id` | user:manage | Edit / role / deactivate / reset password |
| `POST /api/users/:id/unlock` | user:manage | Clear login lock |
| `GET /api/audit?page` | audit:view | Activity log |
| `GET /api/health` | public | Uptime check |

## Other files
- `layout.tsx`: HTML shell, fonts (Inter, Urbanist), metadata.
- `globals.css`: Tailwind + Coditas brand tokens + reusable classes (`btn-primary`, `card`, `input`, `alert-*`).
- `error.tsx` / `not-found.tsx`: friendly error pages.

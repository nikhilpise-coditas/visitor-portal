# `src/lib/` — Shared helpers

| File | Used by | Purpose |
|---|---|---|
| `config.ts` | server | All tunable settings (time zone, session length, lockout, upload limit, ID-required rule) and `AUTH_SECRET` loading |
| `permissions.ts` | server + browser | **Role → permission matrix** (single source of truth) and `can(role, permission)` |
| `validation.ts` | server | zod schemas for every input (interviews, users, login, passwords) + `fieldErrors()` |
| `dates.ts` | server + browser | Date/time parsing, formatting, month grid, "today" in office time zone |
| `errors.ts` | server | `AppError` + helpers (`badRequest`, `forbidden`, `notFound`, `conflict`...) |
| `api.ts` | API routes | `withAuth(permission, handler)`, `withPublic`, JSON responses, CSRF check, `parseId`, `readJson` |
| `client-api.ts` | browser | `api()` fetch wrapper; throws `ApiClientError` with field errors; redirects to login on 401 |
| `auth/password.ts` | server | bcrypt hash/verify |
| `auth/token.ts` | server | Sign/verify session JWT, cookie settings |
| `auth/session.ts` | pages/layouts | `getCurrentUser()`, `requirePageUser(permission)` |

**To change what a role can do**, edit the matrix in `permissions.ts`; pages, buttons and APIs all follow it.

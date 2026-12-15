# `src/services/` — Business rules & data access

The heart of the app. Each service is plain TypeScript (no Next.js imports), so it is easy to unit-test and reuse from scripts.
API routes do: **authenticate → validate input → call a service → return JSON**.

| File | Responsibility | Key rules |
|---|---|---|
| `auth.service.ts` | Login, session → user lookup, change own password | 5 failures → 15-min lock; same error for unknown user / wrong password; inactive or revoked sessions rejected |
| `users.service.ts` | List/create/update/unlock users, `ensureSuperAdmin` for seeding | Unique usernames; no self-deactivate/self-demote; ≥1 active Super Admin; password/role/active changes revoke sessions; hashes never leave the service |
| `interviews.service.ts` | Schedule, list, edit, cancel, delete, check-in, check-out, calendar counts | Status flow `SCHEDULED → CHECKED_IN → CHECKED_OUT` or `SCHEDULED → CANCELLED`; check-in only on visit date (office time zone) and only with an ID document; records who/when |
| `documents.service.ts` | Store/list/serve/delete photo IDs and webcam photos | Max 3 MB; type detected from file bytes (PDF/JPEG/PNG/WEBP); `ID_PDF` must be a PDF; filenames sanitised |
| `audit.service.ts` | Write and read the activity log | Called by the other services for every important action |
| `types.ts` | `SessionUser`, the signed-in user passed to services | |

Errors are thrown as `AppError(status, message)` (`src/lib/errors.ts`) and converted to HTTP responses by `src/lib/api.ts`.

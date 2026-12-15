# `tests/` — Automated tests (Vitest)

Run with `npm test`. See [../docs/TESTING.md](../docs/TESTING.md) for the full test plan and results.

| Path | Type | Covers |
|---|---|---|
| `setup.ts` | setup | Gives every test file a fresh temporary SQLite DB in `.tmp/` and runs migrations |
| `helpers.ts` | helpers | `makeUser(role)`, sample PDF/PNG/JPEG bytes |
| `unit/permissions.test.ts` | unit | Role permission matrix |
| `unit/dates-validation.test.ts` | unit | Date helpers, time zone, input validation rules |
| `integration/auth-users.test.ts` | integration | Login, lockout, sessions, user management rules, audit |
| `integration/interviews-documents.test.ts` | integration | Scheduling, status flow, check-in/out rules, uploads |

Add new tests next to the area you change; name files `*.test.ts`.

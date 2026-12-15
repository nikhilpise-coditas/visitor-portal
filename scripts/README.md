# `scripts/` — Command-line scripts

| File | npm script | Purpose |
|---|---|---|
| `migrate.ts` | `npm run db:migrate` | Applies SQL migrations from `/drizzle` to `DATABASE_URL`. Idempotent. |
| `seed.ts` | `npm run db:seed` | Creates the Super Admin from `SEED_SUPERADMIN_*` (defaults: `nikhil.pise` / `nikhil@123`) if missing. Never overwrites. |
| `seed.ts --demo` | `npm run db:seed:demo` | Also creates demo HR/Security users (password `Demo@1234`) and sample interviews around today. **Local/testing only.** |
| `smoke-test.mjs` | `npm run test:e2e` | End-to-end HTTP test against a running server (`BASE_URL`). |
| `load-env.ts` | – | Loads `.env.local` / `.env` for the scripts above. |

`migrate` + `seed` run automatically on Vercel through `npm run vercel-build`.

# `drizzle/` — SQL migrations (generated)

Files here are **generated** by `npm run db:generate` from `src/db/schema.ts`. Do not edit them by hand.
They are applied in order by `npm run db:migrate` (and automatically on every Vercel deploy). Commit them to git.

- `0000_init.sql`: initial tables: users, interviews, visitor_documents, audit_logs.
- `meta/`: Drizzle's bookkeeping (snapshots + journal).

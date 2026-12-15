# `src/db/` — Database

| File | Purpose |
|---|---|
| `schema.ts` | **All tables and enums** (Drizzle ORM). The single source of truth for the data model. |
| `client.ts` | Opens the connection from `DATABASE_URL` (local SQLite file or Turso) and exposes `getDb()`. |

## Tables

| Table | Holds | Notable columns |
|---|---|---|
| `users` | Staff who sign in | `username` (unique), `role` (SUPER_ADMIN/HR/SECURITY), `password_hash`, `is_active`, `failed_logins`, `locked_until`, `session_version` |
| `interviews` | One scheduled visit | candidate details, `poc_name`, `interviewer_name`, `visit_date` (YYYY-MM-DD), `slot_start`/`slot_end` (HH:MM), `status`, `check_in_at`/`check_out_at` + who, `created_by` |
| `visitor_documents` | Photo ID PDFs / images / webcam photos | `interview_id`, `kind` (ID_PDF/ID_IMAGE/WEBCAM_PHOTO), `mime_type`, `size_bytes`, `data` (blob), `uploaded_by` |
| `audit_logs` | Activity trail | `actor_id`/`actor_name`, `action`, `entity_type`/`entity_id`, `details` (JSON), `created_at` |

Timestamps are ISO-8601 UTC strings. Visit date/slot are local office time.

## Changing the schema
1. Edit `schema.ts`.
2. `npm run db:generate`: creates a new SQL file in `/drizzle`.
3. `npm run db:migrate`: applies it locally. On Vercel it is applied automatically at deploy.

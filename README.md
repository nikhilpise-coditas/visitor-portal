# Visitor Portal — Interview Visitor Management

A web portal to track candidates who visit the office for interviews.

- **HR** schedules interviews (candidate, date, time slot, HR POC, interviewer).
- **Security Guards** see who is expected today, capture a **photo ID (PDF/image) or webcam photo**, and record **check-in / check-out** times.
- **Super Admin** manages users and roles, sees the activity log, and can do everything.
- Everyone gets a **Day view** and a **Calendar (month) view**.

| Document | What it is for |
|---|---|
| [docs/BRD.md](docs/BRD.md) | Business Requirements Document: scope, roles, rules, acceptance criteria |
| [docs/USER_GUIDE.md](docs/USER_GUIDE.md) | Step-by-step guide for Super Admin, HR and Security Guard |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Putting the portal live on Vercel (or similar) |
| [docs/TESTING.md](docs/TESTING.md) | What is tested and how to run the tests |

---

## Tech stack (and why)

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js 16** (App Router, TypeScript) | One codebase for UI + API; deploys to Vercel with zero configuration |
| Styling | **Tailwind CSS 4** with Coditas brand colours/fonts | Fast, consistent, responsive (desktop, tablet at the gate, phone) |
| Database | **SQLite locally / Turso (libSQL) in production** via **Drizzle ORM** | Same code everywhere; Turso has a free tier and works from serverless |
| Auth | Username + password, **bcrypt** hashes, **signed JWT in an HttpOnly cookie** (`jose`) | No external identity service needed; sessions revocable per user |
| Validation | **zod** | Same rules on every API endpoint, friendly per-field errors |
| Files | Photo IDs/webcam photos stored **in the database** (max 3 MB, type checked by file signature) | No extra storage service to configure |
| Tests | **Vitest** (unit + integration) and an HTTP **smoke test** script | See [docs/TESTING.md](docs/TESTING.md) |

---

## Quick start (local)

Requirements: **Node.js 20.9+** (22 or 24 LTS recommended).

```bash
npm install
cp .env.example .env.local     # Windows PowerShell: Copy-Item .env.example .env.local
npm run setup                  # create tables + Super Admin
npm run db:seed:demo           # optional: demo HR/Security users and sample interviews
npm run dev                    # http://localhost:3000
```

Sign in as the Super Admin: **`nikhil.pise` / `nikhil@123`**, then change the password under **My Account**.

Demo users (created by `db:seed:demo` only; password `Demo@1234`):

| Username | Role |
|---|---|
| `hr.priya`, `hr.rahul` | HR |
| `security.ramesh`, `security.suresh` | Security Guard |

> Do **not** run `db:seed:demo` on the production database.

### npm scripts

| Script | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` / `npm start` | Production build / run it |
| `npm run vercel-build` | What Vercel runs: migrate DB → ensure Super Admin → build |
| `npm run setup` | `db:migrate` + `db:seed` (safe to run any time) |
| `npm run db:generate` | Create a new SQL migration after editing `src/db/schema.ts` |
| `npm run db:migrate` | Apply pending migrations |
| `npm run db:seed` | Create the Super Admin if missing (never overwrites) |
| `npm run db:seed:demo` | Also add demo users + sample interviews |
| `npm test` | Unit + integration tests (uses a throw-away database) |
| `npm run test:e2e` | HTTP smoke test against a running server (`BASE_URL=...`) |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript checks |

---

## Folder structure

Each important folder has its own `README.md` describing what belongs there.

```
visitor-portal/
├── docs/                      Business & user documentation (BRD, User Guide, Deployment, Testing)
├── drizzle/                   Generated SQL migrations (do not edit by hand)  → drizzle/README.md
├── scripts/                   CLI scripts: migrate, seed, smoke test          → scripts/README.md
├── tests/                     Automated tests                                 → tests/README.md
│   ├── unit/                  Pure logic: permissions, dates, validation
│   └── integration/           Services against a real (temporary) database
├── src/
│   ├── app/                   Next.js routes: pages + API                     → src/app/README.md
│   │   ├── (portal)/          Signed-in pages (sidebar layout + auth guard)
│   │   │   ├── dashboard/     Day view
│   │   │   ├── calendar/      Month calendar view
│   │   │   ├── interviews/    Schedule / view / edit a visit
│   │   │   ├── admin/         Users + Activity log (Super Admin)
│   │   │   └── account/       Change own password
│   │   ├── login/             Sign-in page
│   │   └── api/               JSON API (one folder per endpoint)
│   ├── components/            React UI components, grouped by feature         → src/components/README.md
│   ├── services/              Business rules + database access                → src/services/README.md
│   ├── lib/                   Shared helpers: auth, permissions, validation   → src/lib/README.md
│   └── db/                    Database schema + connection                    → src/db/README.md
├── .env.example               All configuration keys, documented
├── next.config.ts             Security headers, server packages
├── drizzle.config.ts          Migration generator config
└── vitest.config.ts           Test runner config
```

**How a request flows:** page/component → `fetch('/api/...')` → `src/app/api/**/route.ts` (checks login + permission via `withAuth`) → `src/services/*.service.ts` (business rules) → `src/db` (Drizzle) → database.

---

## Configuration (`.env.local` / Vercel environment variables)

| Key | Required | Example / default | Notes |
|---|---|---|---|
| `DATABASE_URL` | yes (prod) | `file:./data/local.db` · `libsql://visitor-portal-xyz.turso.io` | Local file in dev, Turso in prod |
| `DATABASE_AUTH_TOKEN` | prod | – | Turso token |
| `AUTH_SECRET` | **yes (prod)** | 48+ random chars | Signs sessions. Changing it signs everybody out |
| `SEED_SUPERADMIN_USERNAME` | no | `nikhil.pise` | Used only when that user does not exist yet |
| `SEED_SUPERADMIN_PASSWORD` | no | `nikhil@123` | Change after first login |
| `SEED_SUPERADMIN_NAME` | no | `Nikhil Pise` | |
| `APP_TIMEZONE` | no | `Asia/Kolkata` | Defines "today" for check-in |
| `REQUIRE_ID_FOR_CHECKIN` | no | `true` | Set `false` to allow check-in without a photo ID |

---

## Security features

- Passwords hashed with bcrypt; never returned by the API.
- HttpOnly, SameSite=Lax, Secure (in production) session cookie; 12-hour sessions.
- Sessions revoked instantly when a user is deactivated, has their role changed or password reset.
- Account lock for 15 minutes after 5 wrong passwords (Super Admin can unlock).
- Every API checks the role's permission on the server (UI hiding is only cosmetic).
- Cross-site request (CSRF) protection on all state-changing requests.
- Uploads are checked by file signature (real PDF/JPEG/PNG/WEBP), size-limited, names sanitised.
- Security headers (no framing, no MIME sniffing, HSTS, camera allowed only for this site).
- Full activity log of sign-ins, scheduling changes, check-ins/outs and uploads.

---

## Troubleshooting (local Windows machines)

Some corporate Windows PCs block unsigned native `.node` files ("An Application Control policy has blocked this file"). On such machines:

- `npm test` works as-is (Vitest 3 uses esbuild).
- For `next dev`/`next build`, install the WebAssembly compiler locally and point Next.js at it:

  ```powershell
  npm install --no-save --force @next/swc-wasm-nodejs@16.5.1
  $env:NEXT_TEST_WASM_DIR = "$PWD\node_modules\@next\swc-wasm-nodejs"
  npx next build --webpack
  npx next dev --webpack
  ```

This only affects that local PC. Vercel builds on Linux and is not affected.

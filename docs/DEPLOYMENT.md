# Deployment Guide (Vercel + Turso)

The portal is a standard Next.js app. You upload the code to Vercel; Vercel runs `npm run vercel-build` automatically, which:

1. applies database migrations (`db:migrate`),
2. creates the Super Admin if it does not exist (`db:seed`),
3. builds the app.

Because Vercel's servers have no permanent disk, the database must be hosted. **Turso** (hosted SQLite/libSQL) is used. The free tier is plenty for this portal.

---

## Step 1: Create the database (Turso, ~3 minutes)

1. Sign up at <https://turso.tech> (GitHub login works).
2. Create a database, e.g. **visitor-portal**, in the region closest to you (e.g. *Mumbai* `bom` if available, otherwise Singapore).
3. Open the database page and copy:
   - **Database URL**: looks like `libsql://visitor-portal-<org>.turso.io`
   - **Auth token**: "Create token" → read & write → copy it.

(With the Turso CLI: `turso db create visitor-portal`, `turso db show visitor-portal --url`, `turso db tokens create visitor-portal`.)

## Step 2: Generate a session secret

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Copy the output. This is your `AUTH_SECRET`.

## Step 3: Put the code on Vercel

**Option A: through GitHub (recommended, auto-deploys on every push)**
1. Create a private GitHub repository and push the `visitor-portal` folder to it.
2. In Vercel: **Add New… → Project → Import** the repository.
3. Framework preset: **Next.js** (auto-detected). Root directory: the folder that contains `package.json`.

**Option B: from your computer with the Vercel CLI**
```bash
npm i -g vercel
cd visitor-portal
vercel            # first time: links/creates the project
vercel --prod     # production deployment
```

## Step 4: Set environment variables (Vercel → Project → Settings → Environment Variables)

| Key | Value |
|---|---|
| `DATABASE_URL` | `libsql://visitor-portal-<org>.turso.io` |
| `DATABASE_AUTH_TOKEN` | the Turso token |
| `AUTH_SECRET` | the random string from Step 2 |
| `SEED_SUPERADMIN_USERNAME` | `nikhil.pise` |
| `SEED_SUPERADMIN_PASSWORD` | `nikhil@123` (change in the app after first login) |
| `SEED_SUPERADMIN_NAME` | `Nikhil Pise` |
| `APP_TIMEZONE` | `Asia/Kolkata` (optional) |

Apply them to **Production** (and Preview if you use preview deployments with a separate database).
Then **Redeploy** so the build picks them up.

## Step 5: First login

1. Open the Vercel URL (e.g. `https://visitor-portal.vercel.app`).
2. Sign in as `nikhil.pise` / `nikhil@123`.
3. **My Account → Change password.**
4. **Users → + Add user** for your HR and Security staff.

Check health any time: `https://<your-domain>/api/health` returns `{"status":"ok"}`.

---

## Custom domain

Vercel → Project → Settings → **Domains** → add e.g. `visitors.yourcompany.com` and create the DNS record Vercel shows. HTTPS is automatic (needed for the webcam).

## Updating the app later

- Push to GitHub (Option A) or run `vercel --prod` (Option B).
- If you changed `src/db/schema.ts`, run `npm run db:generate` locally first and commit the new file in `drizzle/`. The deploy applies it automatically.

## Backups

Turso keeps point-in-time backups on paid plans. On the free plan, export regularly:
`turso db shell visitor-portal .dump > backup.sql`.

## Other hosts

Any Node.js host works (Render, Railway, Azure App Service, a VM):
```bash
npm ci
npm run setup       # migrate + Super Admin
npm run build
npm start           # listens on port 3000 (PORT env var to change)
```
On a host with a persistent disk you may keep `DATABASE_URL=file:./data/portal.db` instead of Turso. Back the file up.

## Production checklist

- [ ] `AUTH_SECRET` set to a long random value (without it, sign-in fails in production with an explicit error)
- [ ] `DATABASE_URL` / `DATABASE_AUTH_TOKEN` point to Turso (not a file) on Vercel
- [ ] Super Admin password changed after first login
- [ ] Demo data **not** seeded in production (`db:seed:demo` is for local only)
- [ ] Custom domain with HTTPS (Vercel default)
- [ ] `/api/health` added to your uptime monitor

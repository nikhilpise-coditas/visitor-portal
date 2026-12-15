# Testing

Three layers of testing were run before hand-over. Re-run them after any change.

| Layer | Command | What it covers | Last result |
|---|---|---|---|
| Static checks | `npm run lint` and `npm run typecheck` | ESLint (Next.js rules) + strict TypeScript | 0 errors, 0 warnings |
| Unit + integration | `npm test` | Permissions, dates, validation; services against a fresh temporary SQLite database | **43 / 43 passed** |
| End-to-end HTTP | `npm run test:e2e` (server must be running) | Real login cookies, role access, HR → Security flow, uploads, admin actions | **42 / 42 passed** |
| Manual browser walkthrough | – | UI for all three roles, desktop + phone width | Passed (see below) |

## 1. Unit & integration tests (`tests/`)

They never touch `data/local.db`: each test file gets a brand-new database in `.tmp/`.

- **Permissions**: the full role matrix (HR cannot check in/see IDs/manage users; Security cannot schedule/edit; Admin can do all).
- **Dates & validation**: leap years, month grids, office time zone, slot end > start, email/phone, username/password rules, partial updates not wiping fields.
- **Auth & users**: Super Admin seeding is idempotent; login; same error for unknown user vs wrong password; lockout after 5 failures + unlock; deactivation, role change and password reset revoke sessions; cannot demote/deactivate self; last Super Admin protected; change own password; audit entries.
- **Interviews & documents**: create/list/sort/count; update rules; cancel rules; check-in requires ID and correct date; full check-in → check-out with who/when; no checkout before check-in; date locked after check-in; file signature detection; disguised/empty/oversized/mismatched files rejected; filename sanitised; documents removed with the visit.

## 2. End-to-end smoke test (`scripts/smoke-test.mjs`)

```bash
npm run build && npm start                        # terminal 1
BASE_URL=http://localhost:3000 npm run test:e2e   # terminal 2 (PowerShell: $env:BASE_URL="http://localhost:3000"; npm run test:e2e)
```
Needs the demo users (`npm run db:seed:demo`). It cleans up after itself (deletes its test visit, deactivates its test user).

Checks include: health endpoint; anonymous API → 401 and pages → redirect to login; HttpOnly cookie; security headers; HR/Security blocked from user list and audit log; Security blocked from scheduling/editing; HR blocked from check-in and from viewing/uploading IDs; CSRF (cross-site POST) blocked; validation field errors; check-in blocked without ID; fake PDF rejected; real PDF upload + download with correct content type; check-in/out; HR sees times; calendar counts; admin adds user, duplicate rejected, new user can log in, deactivation revokes the session; audit log populated; logout.

## 3. Manual browser walkthrough (performed)

| Step | Result |
|---|---|
| Login page renders with Coditas branding; wrong password shows error | ✔ |
| **Security** (`security.ramesh`): sees only Day View / Calendar / My Account; "ID not captured" hints; check-in disabled until ID captured | ✔ |
| Webcam dialog: with camera blocked → clear error message; with a camera stream → live preview, capture, retake, save | ✔ |
| PDF upload → thumbnail card, View/Download links; check-in records time + guard; Check out button appears | ✔ |
| **HR** (`hr.priya`): Schedule form validation highlights missing fields; saving shows the visit; no Photo ID panel for HR | ✔ |
| HR opening `/admin/users` is redirected with "no access" | ✔ |
| Calendar month grid with coloured status dots, counts, click-through to day view | ✔ |
| **Super Admin**: Users list with role filters, Add user dialog, Activity log | ✔ |
| Phone width (375 px): card layout with Check in/out buttons visible, Menu button | ✔ |

Note: real webcam hardware could not be exercised in the test browser (camera access is blocked there), so the capture flow was verified with a simulated camera stream. Test once on the actual gate device after deployment.

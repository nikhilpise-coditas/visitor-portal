# Business Requirements Document (BRD)
## Interview Visitor Portal

| | |
|---|---|
| **Document version** | 1.0 |
| **Date** | 8 December 2026 |
| **Owner / Sponsor** | Nikhil Pise (Super Admin) |
| **Status** | Built, tested, ready for deployment |

---

## 1. Purpose

Candidates visit the office for interviews every day. Today, HR and the front gate track these visits informally, so:

- Security does not always know who is expected, at what time, or whom they are meeting.
- There is no reliable record of when a candidate entered and left the building.
- Photo identity proof is not captured consistently.

The **Interview Visitor Portal** gives HR, Security and administrators one shared, auditable system for these visits.

## 2. Objectives

| # | Objective | Measure of success |
|---|---|---|
| O1 | Security knows in advance who is coming | 100% of interview visitors are scheduled in the portal before arrival |
| O2 | Verified identity for every visitor | Photo ID (PDF/image) or webcam photo attached before check-in |
| O3 | Accurate entry/exit record | Check-in and check-out time + guard name recorded for every visit |
| O4 | Controlled access | Only authorised staff can sign in; each role sees only what it needs |
| O5 | Traceability | Every important action is logged with who and when |

## 3. Scope

**In scope**
- Role-based web portal (desktop, tablet, phone browsers).
- User management by Super Admin.
- Interview scheduling by HR.
- Gate check-in/check-out with photo ID upload or webcam capture by Security.
- Day view and month calendar view for all roles.
- Activity (audit) log.

**Out of scope (possible future phases)**
- Email/SMS notifications to candidates or interviewers.
- Visitor badge printing / QR codes.
- Non-interview visitors (vendors, guests).
- Single sign-on (Google/Microsoft), multi-office support, reports export.

## 4. Stakeholders & roles

| Role | Who | What they can do |
|---|---|---|
| **Super Admin** | Portal owner (initial user `nikhil.pise`) | Everything: manage users and roles, schedule/edit/cancel/delete visits, check in/out, view/upload/delete IDs, view activity log |
| **HR** | Recruitment team | Schedule, edit and cancel interviews; view day and calendar views including check-in/out times |
| **Security Guard** | Gate / reception security | View scheduled visits (read-only); upload photo ID or take webcam photo; check candidates in and out |

### 4.1 Permission matrix

| Capability | Super Admin | HR | Security |
|---|:-:|:-:|:-:|
| Sign in, change own password | ✔ | ✔ | ✔ |
| Day view & calendar view | ✔ | ✔ | ✔ |
| Schedule / edit / cancel interview | ✔ | ✔ | ✖ |
| Permanently delete interview | ✔ | ✖ | ✖ |
| Upload / view photo ID & webcam photo | ✔ | ✖ | ✔ |
| Delete an uploaded document | ✔ | ✖ | ✖ |
| Check in / check out | ✔ | ✖ | ✔ |
| View user list & user details | ✔ | ✖ | ✖ |
| Add users, change roles, deactivate, reset password, unlock | ✔ | ✖ | ✖ |
| View activity log | ✔ | ✖ | ✖ |

## 5. Functional requirements

### FR-1 Authentication
| ID | Requirement |
|---|---|
| FR-1.1 | Users sign in with username + password. |
| FR-1.2 | A Super Admin account `nikhil.pise` is created automatically on first deployment (password `nikhil@123`, to be changed after first login). |
| FR-1.3 | After 5 consecutive wrong passwords the account is locked for 15 minutes; Super Admin can unlock it. |
| FR-1.4 | Sessions expire after 12 hours. Deactivating a user, changing their role or resetting their password signs them out immediately. |
| FR-1.5 | Users can change their own password (min 8 characters, at least one letter and one number). |

### FR-2 User management (Super Admin only)
| ID | Requirement |
|---|---|
| FR-2.1 | Add a user with full name, username, optional email, role (Super Admin / HR / Security Guard) and initial password. |
| FR-2.2 | Usernames are unique (3–40 characters: letters, numbers, `.` `-` `_`). |
| FR-2.3 | Edit name, email, role; reset password; activate/deactivate. Users are never hard-deleted (keeps history). |
| FR-2.4 | A Super Admin cannot deactivate or change the role of their own account, and the last active Super Admin cannot be removed. |
| FR-2.5 | Only Super Admins can see the user list and user details. |

### FR-3 Interview scheduling (HR, Super Admin)
| ID | Requirement |
|---|---|
| FR-3.1 | Required: candidate name, date of visit, slot start & end time, HR point of contact (POC, defaults to the logged-in HR), interviewer name. Optional: position, phone, email, notes. |
| FR-3.2 | End time must be after start time. |
| FR-3.3 | Visits can be edited while *Expected* or *Checked in* (date is locked once checked in). |
| FR-3.4 | *Expected* visits can be cancelled. Cancelled and completed visits are read-only. |

### FR-4 Gate entry (Security, Super Admin)
| ID | Requirement |
|---|---|
| FR-4.1 | Security sees all visits for the selected day, with status and ID-capture indicator. |
| FR-4.2 | Security can upload the candidate's photo ID as **PDF** (or JPG/PNG/WEBP image), max 3 MB. |
| FR-4.3 | Security can **take a photo using the webcam** from the browser. |
| FR-4.4 | Check-in requires at least one ID document/photo (configurable) and is allowed only on the visit date (office time zone). |
| FR-4.5 | Check-in and check-out record the exact time and the guard who did it. Check-out only after check-in. |
| FR-4.6 | Security cannot create, edit or cancel visits. |

### FR-5 Views (all roles)
| ID | Requirement |
|---|---|
| FR-5.1 | **Day view**: visits for one date, sorted by time slot, with totals (total, expected, inside office, checked out, cancelled), search and status filter, previous/next/today navigation and date picker. |
| FR-5.2 | **Calendar view**: month grid with the visits on each day, colour-coded by status; clicking a day opens its day view. |
| FR-5.3 | Today's day view refreshes automatically every minute. |
| FR-5.4 | On phones, visits are shown as cards with the action buttons visible. |

### FR-6 Activity log (Super Admin)
| ID | Requirement |
|---|---|
| FR-6.1 | Record sign-ins, account locks, user changes, interview create/edit/cancel/delete, check-in/out and document upload/delete with actor and time. |
| FR-6.2 | Paginated, newest first. |

## 6. Visit status lifecycle

```
            check-in (needs ID, on visit date)          check-out
EXPECTED ───────────────────────────────────► CHECKED IN ─────────► CHECKED OUT
   │
   └── cancel (HR / Admin) ──► CANCELLED
```

## 7. Non-functional requirements

| Area | Requirement |
|---|---|
| Security | Hashed passwords, HttpOnly secure cookies, server-side permission checks on every API, CSRF protection, file-type verification, security headers. |
| Availability | Hosted on Vercel (serverless) + Turso database; health check at `/api/health`. |
| Performance | Day view loads in under 2 seconds for up to several hundred visits per day. |
| Usability | Works on desktop, tablet and phone browsers; Coditas branding; clear error messages. |
| Privacy | ID documents are visible only to Security and Super Admin; HR sees status and times but not IDs. |
| Maintainability | TypeScript, layered code (UI → API → services → DB), documented folders, automated tests. |

## 8. Assumptions & constraints

- One office location and time zone (`APP_TIMEZONE`, default Asia/Kolkata).
- The gate device has a modern browser (Chrome, Edge, Safari, Firefox). Webcam capture needs HTTPS (provided by Vercel) and camera permission.
- Uploaded files are limited to 3 MB (hosting request-size limit is 4.5 MB).

## 9. Acceptance criteria (all verified — see [TESTING.md](TESTING.md))

1. Super Admin `nikhil.pise` can sign in and add HR and Security users. ✔
2. HR can schedule an interview; it appears in the day and calendar views for all roles. ✔
3. Security cannot schedule or edit; HR cannot check in or see ID documents; neither can see users. ✔
4. Security cannot check a candidate in without a photo ID; after uploading a PDF or webcam photo, check-in and check-out record time and guard. ✔
5. HR sees the check-in/out times. ✔
6. Deactivated users are signed out and cannot sign in. ✔
7. All the above actions appear in the activity log. ✔

## 10. Glossary

| Term | Meaning |
|---|---|
| POC | HR point of contact responsible for the candidate |
| Visit | One scheduled interview appearance of a candidate at the office |
| Check-in / Check-out | Time the candidate enters / leaves, recorded by Security |

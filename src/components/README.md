# `src/components/` — UI components

React components rendered in the browser (`"use client"`). They call the API through `src/lib/client-api.ts` and never touch the database directly.

| Folder / file | Contents |
|---|---|
| `ui/index.tsx` | Small shared pieces: `PageHeader`, `StatusBadge`, `RoleBadge`, `Field`, `Modal`, `Spinner`, `EmptyState`, `StatCard` |
| `layout/Sidebar.tsx` | Left navigation (filtered by role), user info, sign out; becomes a top bar + menu on phones |
| `auth/LoginForm.tsx` | Sign-in form |
| `auth/ChangePasswordForm.tsx` | My Account → change password |
| `interviews/DayView.tsx` | Day view: date navigation, stats, search/filter, table (desktop) / cards (phone), check-in/out buttons |
| `interviews/CalendarView.tsx` | Month grid with visits per day |
| `interviews/InterviewForm.tsx` | Create / edit a visit (HR, Admin) |
| `interviews/InterviewDetail.tsx` | Visit page: details, gate entry timeline, actions |
| `interviews/DocumentsPanel.tsx` | Photo ID upload (PDF/image), list, view/download/delete |
| `interviews/WebcamCapture.tsx` | Camera preview → capture → retake/use photo |
| `admin/UsersAdmin.tsx` | User list, filters, add/edit dialog, unlock |
| `admin/AuditLog.tsx` | Paginated activity log |

**Conventions**
- Role-based buttons use `can(role, "permission")` from `src/lib/permissions.ts`. This only hides buttons; the API enforces the real check.
- Import only *types* from `src/services`/`src/db` here (`import type`), never runtime server code.
- Styling uses Tailwind classes and the brand classes defined in `src/app/globals.css`.

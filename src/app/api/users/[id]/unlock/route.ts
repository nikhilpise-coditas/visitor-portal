/** POST /api/users/:id/unlock  (Super Admin only) - clear a lock caused by failed logins. */
import { json, parseId, withAuth } from "@/lib/api";
import { unlockUser } from "@/services/users.service";

export const POST = withAuth<{ id: string }>("user:manage", async (_req, user, { id }) =>
  json({ user: await unlockUser(user, parseId(id)) }),
);

/** PATCH /api/users/:id  (Super Admin only) - edit name/email/role, activate/deactivate, reset password. */
import { json, parseId, readJson, withAuth } from "@/lib/api";
import { userUpdateSchema } from "@/lib/validation";
import { updateUser } from "@/services/users.service";

export const PATCH = withAuth<{ id: string }>("user:manage", async (req, user, { id }) => {
  const input = userUpdateSchema.parse(await readJson(req));
  return json({ user: await updateUser(user, parseId(id), input) });
});

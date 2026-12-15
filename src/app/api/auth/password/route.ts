/** POST /api/auth/password { currentPassword, newPassword } -> change own password (signs out other devices). */
import { json, readJson, withAuth } from "@/lib/api";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth/token";
import { changePasswordSchema } from "@/lib/validation";
import { changeOwnPassword } from "@/services/auth.service";

export const POST = withAuth(null, async (req, user) => {
  const { currentPassword, newPassword } = changePasswordSchema.parse(await readJson(req));
  const token = await changeOwnPassword(user, currentPassword, newPassword);
  const res = json({ ok: true });
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  return res;
});

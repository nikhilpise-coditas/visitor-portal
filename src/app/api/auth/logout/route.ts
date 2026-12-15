/** POST /api/auth/logout -> clears the session cookie. */
import { json, withPublic } from "@/lib/api";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth/token";

export const POST = withPublic(async () => {
  const res = json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
  return res;
});

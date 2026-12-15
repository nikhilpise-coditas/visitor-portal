/** POST /api/auth/login  { username, password }  -> sets the session cookie. */
import { json, readJson, withPublic } from "@/lib/api";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth/token";
import { loginSchema } from "@/lib/validation";
import { login } from "@/services/auth.service";

export const POST = withPublic(async (req) => {
  const { username, password } = loginSchema.parse(await readJson(req));
  const { user, token } = await login(username, password);
  const res = json({ user });
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  return res;
});

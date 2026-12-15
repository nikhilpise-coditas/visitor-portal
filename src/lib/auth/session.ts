/** Next.js glue: read the session cookie in Server Components / Route Handlers. */
import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { can, type Permission } from "@/lib/permissions";
import { getUserFromToken } from "@/services/auth.service";
import type { SessionUser } from "@/services/types";
import { SESSION_COOKIE } from "./token";

/** Current user for this request (memoised per request). */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const store = await cookies();
  return getUserFromToken(store.get(SESSION_COOKIE)?.value);
});

/** For pages: redirect to /login when signed out, or to /dashboard when the role lacks permission. */
export async function requirePageUser(permission?: Permission): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (permission && !can(user.role, permission)) redirect("/dashboard?denied=1");
  return user;
}

/** Login, session lookup and password change. Framework-independent (no Next.js imports). */
import { eq, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { users, type User } from "@/db/schema";
import { config } from "@/lib/config";
import { AppError, badRequest, unauthorized } from "@/lib/errors";
import { burnPasswordCheck, hashPassword, verifyPassword } from "@/lib/auth/password";
import { signSessionToken, verifySessionToken } from "@/lib/auth/token";
import { recordAudit } from "@/services/audit.service";
import type { SessionUser } from "@/services/types";

export function toSessionUser(u: Pick<User, "id" | "username" | "fullName" | "role">): SessionUser {
  return { id: u.id, username: u.username, fullName: u.fullName, role: u.role };
}

const GENERIC_LOGIN_ERROR = "Invalid username or password.";

export async function login(username: string, password: string): Promise<{ user: SessionUser; token: string }> {
  const db = getDb();
  const [user] = await db.select().from(users).where(eq(users.username, username.trim().toLowerCase()));

  if (!user) {
    await burnPasswordCheck(password);
    throw unauthorized(GENERIC_LOGIN_ERROR);
  }

  if (user.lockedUntil && new Date(user.lockedUntil) > new Date()) {
    throw new AppError(423, `Account locked after too many failed attempts. Try again after ${config.lockMinutes} minutes or ask the Super Admin to reset your password.`);
  }

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) {
    const failed = user.failedLogins + 1;
    const lock = failed >= config.maxFailedLogins;
    await db
      .update(users)
      .set({
        failedLogins: lock ? 0 : failed,
        lockedUntil: lock ? new Date(Date.now() + config.lockMinutes * 60_000).toISOString() : user.lockedUntil,
      })
      .where(eq(users.id, user.id));
    if (lock) await recordAudit(null, "user.locked", "user", user.id, { username: user.username });
    throw unauthorized(GENERIC_LOGIN_ERROR);
  }

  if (!user.isActive) {
    throw new AppError(403, "Your account is deactivated. Please contact the Super Admin.");
  }

  await db
    .update(users)
    .set({ failedLogins: 0, lockedUntil: null, lastLoginAt: new Date().toISOString() })
    .where(eq(users.id, user.id));

  const sessionUser = toSessionUser(user);
  await recordAudit(sessionUser, "auth.login", "user", user.id);
  const token = await signSessionToken({ uid: user.id, ver: user.sessionVersion });
  return { user: sessionUser, token };
}

/** Resolve a session token into the current user; null if invalid, expired, deactivated or revoked. */
export async function getUserFromToken(token: string | undefined | null): Promise<SessionUser | null> {
  const claims = await verifySessionToken(token);
  if (!claims) return null;
  const [user] = await getDb().select().from(users).where(eq(users.id, claims.uid));
  if (!user || !user.isActive || user.sessionVersion !== claims.ver) return null;
  return toSessionUser(user);
}

export async function changeOwnPassword(actor: SessionUser, currentPassword: string, newPassword: string) {
  const db = getDb();
  const [user] = await db.select().from(users).where(eq(users.id, actor.id));
  if (!user) throw unauthorized();
  if (!(await verifyPassword(currentPassword, user.passwordHash))) {
    throw badRequest("Current password is incorrect.", { currentPassword: "Current password is incorrect." });
  }
  await db
    .update(users)
    .set({
      passwordHash: await hashPassword(newPassword),
      sessionVersion: sql`${users.sessionVersion} + 1`,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(users.id, actor.id));
  await recordAudit(actor, "auth.password_changed", "user", actor.id);
  const [fresh] = await db.select().from(users).where(eq(users.id, actor.id));
  // Issue a new token so the current browser stays signed in while all other sessions are revoked.
  return signSessionToken({ uid: fresh.id, ver: fresh.sessionVersion });
}

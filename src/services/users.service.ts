/** Staff user management - Super Admin only (enforced by callers via `user:manage`). */
import { and, asc, eq, ne, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { users, type Role, type User } from "@/db/schema";
import { badRequest, conflict, notFound } from "@/lib/errors";
import { hashPassword } from "@/lib/auth/password";
import type { UserCreateInput, UserUpdateInput } from "@/lib/validation";
import { recordAudit } from "@/services/audit.service";
import type { SessionUser } from "@/services/types";

/** User data safe to send to the browser. */
export type PublicUser = Omit<User, "passwordHash" | "sessionVersion" | "failedLogins"> & { isLocked: boolean };

export function toPublicUser(u: User): PublicUser {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passwordHash, sessionVersion, failedLogins, ...rest } = u;
  return { ...rest, isLocked: !!u.lockedUntil && new Date(u.lockedUntil) > new Date() };
}

export async function listUsers(): Promise<PublicUser[]> {
  // Super Admins first, then HR, then Security; alphabetical within each role.
  const roleOrder = sql`case ${users.role} when 'SUPER_ADMIN' then 0 when 'HR' then 1 else 2 end`;
  const rows = await getDb().select().from(users).orderBy(roleOrder, asc(users.fullName));
  return rows.map(toPublicUser);
}

export async function getUser(id: number): Promise<User> {
  const [u] = await getDb().select().from(users).where(eq(users.id, id));
  if (!u) throw notFound("User not found.");
  return u;
}

export async function createUser(actor: SessionUser | null, input: UserCreateInput): Promise<PublicUser> {
  const db = getDb();
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.username, input.username));
  if (existing) throw conflict(`Username "${input.username}" is already taken.`);

  const [created] = await db
    .insert(users)
    .values({
      username: input.username,
      fullName: input.fullName,
      email: input.email ?? null,
      role: input.role,
      passwordHash: await hashPassword(input.password),
    })
    .returning();
  await recordAudit(actor, "user.created", "user", created.id, { username: created.username, role: created.role });
  return toPublicUser(created);
}

async function countOtherActiveSuperAdmins(excludeId: number) {
  const [{ count }] = await getDb()
    .select({ count: sql<number>`count(*)` })
    .from(users)
    .where(and(eq(users.role, "SUPER_ADMIN" as Role), eq(users.isActive, true), ne(users.id, excludeId)));
  return Number(count);
}

export async function updateUser(actor: SessionUser, id: number, input: UserUpdateInput): Promise<PublicUser> {
  const db = getDb();
  const target = await getUser(id);

  const isSelf = actor.id === id;
  if (isSelf && input.isActive === false) throw badRequest("You cannot deactivate your own account.");
  if (isSelf && input.role && input.role !== target.role) throw badRequest("You cannot change your own role.");

  const losesSuperAdmin =
    target.role === "SUPER_ADMIN" &&
    target.isActive &&
    ((input.role && input.role !== "SUPER_ADMIN") || input.isActive === false);
  if (losesSuperAdmin && (await countOtherActiveSuperAdmins(id)) === 0) {
    throw badRequest("At least one active Super Admin must remain.");
  }

  const patch: Partial<typeof users.$inferInsert> = { updatedAt: new Date().toISOString() };
  const changes: Record<string, unknown> = {};
  if (input.fullName !== undefined) patch.fullName = changes.fullName = input.fullName;
  if (input.email !== undefined) patch.email = changes.email = input.email;
  if (input.role !== undefined) patch.role = changes.role = input.role;
  if (input.isActive !== undefined) patch.isActive = changes.isActive = input.isActive;

  const revokeSessions = input.password !== undefined || input.isActive === false || (input.role !== undefined && input.role !== target.role);
  if (input.password !== undefined) {
    patch.passwordHash = await hashPassword(input.password);
    patch.failedLogins = 0;
    patch.lockedUntil = null;
    changes.password = "reset";
  }

  await db
    .update(users)
    .set(revokeSessions ? { ...patch, sessionVersion: sql`${users.sessionVersion} + 1` } : patch)
    .where(eq(users.id, id));
  await recordAudit(actor, "user.updated", "user", id, { username: target.username, ...changes });
  return toPublicUser(await getUser(id));
}

export async function unlockUser(actor: SessionUser, id: number): Promise<PublicUser> {
  const target = await getUser(id);
  await getDb().update(users).set({ failedLogins: 0, lockedUntil: null }).where(eq(users.id, id));
  await recordAudit(actor, "user.unlocked", "user", id, { username: target.username });
  return toPublicUser(await getUser(id));
}

/**
 * Idempotent: create the Super Admin if the username does not exist yet.
 * Never overwrites an existing user's password.
 */
export async function ensureSuperAdmin(username: string, password: string, fullName: string) {
  const db = getDb();
  const [existing] = await db.select().from(users).where(eq(users.username, username.toLowerCase()));
  if (existing) return { created: false, user: toPublicUser(existing) };
  const [created] = await db
    .insert(users)
    .values({
      username: username.toLowerCase(),
      fullName,
      role: "SUPER_ADMIN",
      passwordHash: await hashPassword(password),
    })
    .returning();
  await recordAudit(null, "user.created", "user", created.id, { username: created.username, role: "SUPER_ADMIN", via: "seed" });
  return { created: true, user: toPublicUser(created) };
}

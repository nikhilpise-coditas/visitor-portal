import { describe, expect, it } from "vitest";
import { changeOwnPassword, getUserFromToken, login } from "@/services/auth.service";
import { createUser, ensureSuperAdmin, listUsers, unlockUser, updateUser } from "@/services/users.service";
import { listAudit } from "@/services/audit.service";
import { AppError } from "@/lib/errors";
import { makeUser } from "../helpers";

async function expectAppError(p: Promise<unknown>, status: number) {
  const err = await p.then(() => null, (e) => e);
  expect(err).toBeInstanceOf(AppError);
  expect((err as AppError).status).toBe(status);
  return err as AppError;
}

describe("super admin seeding", () => {
  it("creates the super admin once and never overwrites it", async () => {
    const first = await ensureSuperAdmin("nikhil.pise", "nikhil@123", "Nikhil Pise");
    expect(first.created).toBe(true);
    expect(first.user.role).toBe("SUPER_ADMIN");
    const again = await ensureSuperAdmin("nikhil.pise", "different1", "X");
    expect(again.created).toBe(false);
    const { user } = await login("nikhil.pise", "nikhil@123");
    expect(user.role).toBe("SUPER_ADMIN");
  });

  it("never exposes password hashes", async () => {
    const users = await listUsers();
    for (const u of users) expect(u).not.toHaveProperty("passwordHash");
  });
});

describe("login", () => {
  it("returns a token that resolves back to the user", async () => {
    const hr = await makeUser("HR");
    const { token, user } = await login(hr.username.toUpperCase(), hr.password);
    expect(user.id).toBe(hr.id);
    expect((await getUserFromToken(token))?.id).toBe(hr.id);
  });

  it("rejects wrong password and unknown user with the same message", async () => {
    const hr = await makeUser("HR");
    const a = await expectAppError(login(hr.username, "wrong-pass1"), 401);
    const b = await expectAppError(login("no.such.user", "whatever1"), 401);
    expect(a.message).toBe(b.message);
  });

  it("locks the account after 5 failed attempts and Super Admin can unlock", async () => {
    const admin = await makeUser("SUPER_ADMIN");
    const sec = await makeUser("SECURITY");
    for (let i = 0; i < 5; i++) await expectAppError(login(sec.username, "bad-pass-1"), 401);
    await expectAppError(login(sec.username, sec.password), 423);
    await unlockUser(admin, sec.id);
    await expect(login(sec.username, sec.password)).resolves.toBeTruthy();
  });

  it("rejects garbage tokens", async () => {
    expect(await getUserFromToken("not-a-jwt")).toBeNull();
    expect(await getUserFromToken(undefined)).toBeNull();
  });
});

describe("user management", () => {
  it("creates users and rejects duplicate usernames", async () => {
    const admin = await makeUser("SUPER_ADMIN");
    const u = await createUser(admin, { username: "guard.one", fullName: "Guard One", email: null, role: "SECURITY", password: "Guard1234" });
    expect(u.role).toBe("SECURITY");
    await expectAppError(createUser(admin, { username: "guard.one", fullName: "Dup", email: null, role: "HR", password: "Guard1234" }), 409);
  });

  it("deactivation blocks login and revokes existing sessions", async () => {
    const admin = await makeUser("SUPER_ADMIN");
    const hr = await makeUser("HR");
    const { token } = await login(hr.username, hr.password);
    await updateUser(admin, hr.id, { isActive: false });
    expect(await getUserFromToken(token)).toBeNull();
    await expectAppError(login(hr.username, hr.password), 403);
  });

  it("password reset by admin revokes sessions and new password works", async () => {
    const admin = await makeUser("SUPER_ADMIN");
    const hr = await makeUser("HR");
    const { token } = await login(hr.username, hr.password);
    await updateUser(admin, hr.id, { password: "NewPass123" });
    expect(await getUserFromToken(token)).toBeNull();
    await expect(login(hr.username, "NewPass123")).resolves.toBeTruthy();
  });

  it("role change takes effect and revokes sessions", async () => {
    const admin = await makeUser("SUPER_ADMIN");
    const hr = await makeUser("HR");
    const { token } = await login(hr.username, hr.password);
    const updated = await updateUser(admin, hr.id, { role: "SECURITY" });
    expect(updated.role).toBe("SECURITY");
    expect(await getUserFromToken(token)).toBeNull();
  });

  it("admin cannot deactivate or demote themselves", async () => {
    const admin = await makeUser("SUPER_ADMIN");
    await expectAppError(updateUser(admin, admin.id, { isActive: false }), 400);
    await expectAppError(updateUser(admin, admin.id, { role: "HR" }), 400);
  });

  it("the last active Super Admin cannot be removed", async () => {
    const all = await listUsers();
    const admins = all.filter((u) => u.role === "SUPER_ADMIN" && u.isActive);
    const actor = await makeUser("HR"); // acting user id differs from targets (service-level check)
    // demote every admin except one
    for (const a of admins.slice(1)) await updateUser({ ...actor, role: "SUPER_ADMIN" }, a.id, { role: "HR" });
    await expectAppError(updateUser({ ...actor, role: "SUPER_ADMIN" }, admins[0].id, { isActive: false }), 400);
  });

  it("users can change their own password", async () => {
    const sec = await makeUser("SECURITY");
    await expectAppError(changeOwnPassword(sec, "wrong-current1", "Another123"), 400);
    const newToken = await changeOwnPassword(sec, sec.password, "Another123");
    expect((await getUserFromToken(newToken))?.id).toBe(sec.id);
    await expect(login(sec.username, "Another123")).resolves.toBeTruthy();
  });

  it("records an audit trail", async () => {
    const { rows } = await listAudit(500);
    const actions = new Set(rows.map((r) => r.action));
    expect(actions.has("user.created")).toBe(true);
    expect(actions.has("auth.login")).toBe(true);
    expect(actions.has("user.updated")).toBe(true);
  });
});

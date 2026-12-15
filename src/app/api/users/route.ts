/**
 * GET  /api/users   (Super Admin only) - all staff users
 * POST /api/users   (Super Admin only) - add a user { username, fullName, email?, role, password }
 */
import { json, readJson, withAuth } from "@/lib/api";
import { userCreateSchema } from "@/lib/validation";
import { createUser, listUsers } from "@/services/users.service";

export const GET = withAuth("user:manage", async () => json({ users: await listUsers() }));

export const POST = withAuth("user:manage", async (req, user) => {
  const input = userCreateSchema.parse(await readJson(req));
  return json({ user: await createUser(user, input) }, 201);
});

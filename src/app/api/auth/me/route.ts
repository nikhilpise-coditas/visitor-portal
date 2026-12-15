/** GET /api/auth/me -> the signed-in user and their permissions. */
import { json, withAuth } from "@/lib/api";
import { permissionsFor } from "@/lib/permissions";

export const GET = withAuth(null, async (_req, user) => json({ user, permissions: permissionsFor(user.role) }));

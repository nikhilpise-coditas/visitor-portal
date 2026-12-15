/** POST /api/interviews/:id/check-out  (Security, Admin) - record exit time. */
import { json, parseId, withAuth } from "@/lib/api";
import { checkOut } from "@/services/interviews.service";

export const POST = withAuth<{ id: string }>("visit:check", async (_req, user, { id }) =>
  json({ interview: await checkOut(user, parseId(id)) }),
);

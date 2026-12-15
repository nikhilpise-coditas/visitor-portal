/** POST /api/interviews/:id/check-in  (Security, Admin) - record arrival time. */
import { json, parseId, withAuth } from "@/lib/api";
import { checkIn } from "@/services/interviews.service";

export const POST = withAuth<{ id: string }>("visit:check", async (_req, user, { id }) =>
  json({ interview: await checkIn(user, parseId(id)) }),
);

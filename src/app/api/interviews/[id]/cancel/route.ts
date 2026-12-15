/** POST /api/interviews/:id/cancel  (HR, Admin) - cancel a scheduled visit. */
import { json, parseId, withAuth } from "@/lib/api";
import { cancelInterview } from "@/services/interviews.service";

export const POST = withAuth<{ id: string }>("interview:cancel", async (_req, user, { id }) =>
  json({ interview: await cancelInterview(user, parseId(id)) }),
);

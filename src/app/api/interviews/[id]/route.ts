/**
 * GET    /api/interviews/:id   (all roles)   - visit details
 * PATCH  /api/interviews/:id   (HR, Admin)   - edit details
 * DELETE /api/interviews/:id   (Admin only)  - permanently delete (use cancel for normal flow)
 */
import { json, parseId, readJson, withAuth } from "@/lib/api";
import { interviewUpdateSchema } from "@/lib/validation";
import { deleteInterview, getInterview, updateInterview } from "@/services/interviews.service";

type P = { id: string };

export const GET = withAuth<P>("interview:view", async (_req, _user, { id }) =>
  json({ interview: await getInterview(parseId(id)) }),
);

export const PATCH = withAuth<P>("interview:update", async (req, user, { id }) => {
  const input = interviewUpdateSchema.parse(await readJson(req));
  return json({ interview: await updateInterview(user, parseId(id), input) });
});

export const DELETE = withAuth<P>("interview:delete", async (_req, user, { id }) => {
  await deleteInterview(user, parseId(id));
  return json({ ok: true });
});

/**
 * GET  /api/interviews?from=YYYY-MM-DD&to=YYYY-MM-DD   (all roles)  - list visits in a date range (max 62 days)
 * POST /api/interviews                                  (HR, Admin)  - schedule a visit
 */
import { badRequest } from "@/lib/errors";
import { json, readJson, withAuth } from "@/lib/api";
import { interviewCreateSchema, interviewRangeSchema } from "@/lib/validation";
import { parseDateString } from "@/lib/dates";
import { createInterview, listInterviews } from "@/services/interviews.service";

export const GET = withAuth("interview:view", async (req) => {
  const sp = req.nextUrl.searchParams;
  const { from, to } = interviewRangeSchema.parse({ from: sp.get("from"), to: sp.get("to") ?? sp.get("from") });
  const days = (parseDateString(to).getTime() - parseDateString(from).getTime()) / 86_400_000;
  if (days > 62) throw badRequest("Date range is limited to 62 days.");
  return json({ interviews: await listInterviews(from, to) });
});

export const POST = withAuth("interview:create", async (req, user) => {
  const input = interviewCreateSchema.parse(await readJson(req));
  return json({ interview: await createInterview(user, input) }, 201);
});

/** GET /api/calendar?from=YYYY-MM-DD&to=YYYY-MM-DD  (all roles) - visit counts per day and status. */
import { badRequest } from "@/lib/errors";
import { json, withAuth } from "@/lib/api";
import { parseDateString } from "@/lib/dates";
import { interviewRangeSchema } from "@/lib/validation";
import { countByDay } from "@/services/interviews.service";

export const GET = withAuth("interview:view", async (req) => {
  const sp = req.nextUrl.searchParams;
  const { from, to } = interviewRangeSchema.parse({ from: sp.get("from"), to: sp.get("to") });
  const days = (parseDateString(to).getTime() - parseDateString(from).getTime()) / 86_400_000;
  if (days > 62) throw badRequest("Date range is limited to 62 days.");
  return json({ days: await countByDay(from, to) });
});

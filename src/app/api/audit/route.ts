/** GET /api/audit?page=1  (Super Admin only) - activity log, newest first, 50 per page. */
import { json, withAuth } from "@/lib/api";
import { listAudit } from "@/services/audit.service";

export const GET = withAuth("audit:view", async (req) => {
  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page")) || 1);
  const { rows, total } = await listAudit(50, (page - 1) * 50);
  return json({ entries: rows, total, page, pageSize: 50 });
});

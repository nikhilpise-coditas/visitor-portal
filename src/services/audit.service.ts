/** Audit trail: who did what, when. Only Super Admin can read it. */
import { desc, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { auditLogs } from "@/db/schema";
import type { SessionUser } from "@/services/types";

export async function recordAudit(
  actor: Pick<SessionUser, "id" | "fullName"> | null,
  action: string,
  entityType: string,
  entityId: string | number | null,
  details?: Record<string, unknown>,
) {
  await getDb()
    .insert(auditLogs)
    .values({
      actorId: actor?.id ?? null,
      actorName: actor?.fullName ?? null,
      action,
      entityType,
      entityId: entityId == null ? null : String(entityId),
      details: details ? JSON.stringify(details) : null,
    });
}

export async function listAudit(limit = 100, offset = 0) {
  const db = getDb();
  const rows = await db.select().from(auditLogs).orderBy(desc(auditLogs.id)).limit(limit).offset(offset);
  const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(auditLogs);
  return { rows, total: Number(count) };
}

import type { Metadata } from "next";
import { AuditLog } from "@/components/admin/AuditLog";
import { requirePageUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Activity Log" };

export default async function AuditPage() {
  await requirePageUser("audit:view");
  return <AuditLog />;
}

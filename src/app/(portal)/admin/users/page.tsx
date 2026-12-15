import type { Metadata } from "next";
import { UsersAdmin } from "@/components/admin/UsersAdmin";
import { requirePageUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage() {
  const user = await requirePageUser("user:manage");
  return <UsersAdmin currentUserId={user.id} />;
}

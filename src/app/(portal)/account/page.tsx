import type { Metadata } from "next";
import { ChangePasswordForm } from "@/components/auth/ChangePasswordForm";
import { PageHeader, RoleBadge } from "@/components/ui";
import { requirePageUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "My Account" };

export default async function AccountPage() {
  const user = await requirePageUser();
  return (
    <div>
      <PageHeader title="My account" />
      <div className="card mb-6 max-w-md">
        <p className="font-heading text-xl font-bold">{user.fullName}</p>
        <p className="mb-2 font-mono text-sm text-grey1">@{user.username}</p>
        <RoleBadge role={user.role} />
      </div>
      <ChangePasswordForm />
    </div>
  );
}

import type { Metadata } from "next";
import { DayView } from "@/components/interviews/DayView";
import { requirePageUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Day View" };

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ date?: string; denied?: string }> }) {
  const user = await requirePageUser("interview:view");
  const { date, denied } = await searchParams;
  return (
    <>
      {denied && <p className="alert-warning mb-4">You do not have access to that page.</p>}
      <DayView role={user.role} initialDate={date} />
    </>
  );
}

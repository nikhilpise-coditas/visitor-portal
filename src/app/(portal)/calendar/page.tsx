import type { Metadata } from "next";
import { CalendarView } from "@/components/interviews/CalendarView";
import { requirePageUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Calendar" };

export default async function CalendarPage() {
  const user = await requirePageUser("interview:view");
  return <CalendarView role={user.role} />;
}

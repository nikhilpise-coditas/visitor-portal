import type { Metadata } from "next";
import { InterviewForm } from "@/components/interviews/InterviewForm";
import { PageHeader } from "@/components/ui";
import { requirePageUser } from "@/lib/auth/session";
import { isValidDateString } from "@/lib/dates";

export const metadata: Metadata = { title: "Schedule Interview" };

export default async function NewInterviewPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const user = await requirePageUser("interview:create");
  const { date } = await searchParams;
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Schedule interview" subtitle="Security will see this visit on the day and check the candidate in at the gate." />
      <InterviewForm defaultPoc={user.fullName} defaultDate={date && isValidDateString(date) ? date : undefined} />
    </div>
  );
}

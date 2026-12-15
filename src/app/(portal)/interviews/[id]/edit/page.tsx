import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { InterviewForm } from "@/components/interviews/InterviewForm";
import { PageHeader } from "@/components/ui";
import { requirePageUser } from "@/lib/auth/session";
import { AppError } from "@/lib/errors";
import { getInterview } from "@/services/interviews.service";

export const metadata: Metadata = { title: "Edit Interview" };

export default async function EditInterviewPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePageUser("interview:update");
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const interview = await getInterview(id).catch((e) => {
    if (e instanceof AppError && e.status === 404) notFound();
    throw e;
  });
  if (interview.status === "CANCELLED" || interview.status === "CHECKED_OUT") redirect(`/interviews/${id}`);
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={`Edit: ${interview.candidateName}`} />
      <InterviewForm existing={interview} defaultPoc={user.fullName} />
    </div>
  );
}

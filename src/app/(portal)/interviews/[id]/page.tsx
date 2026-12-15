import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InterviewDetail } from "@/components/interviews/InterviewDetail";
import { requirePageUser } from "@/lib/auth/session";
import { AppError } from "@/lib/errors";
import { getInterview } from "@/services/interviews.service";

export const metadata: Metadata = { title: "Visit details" };

export default async function InterviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const user = await requirePageUser("interview:view");
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const interview = await getInterview(id).catch((e) => {
    if (e instanceof AppError && e.status === 404) notFound();
    throw e;
  });
  const { saved } = await searchParams;
  return <InterviewDetail key={interview.updatedAt} initial={interview} role={user.role} saved={!!saved} />;
}

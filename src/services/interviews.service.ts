/**
 * Interview visits: scheduling (HR), check-in / check-out (Security), lifecycle rules.
 *
 * Status flow:  SCHEDULED --check-in--> CHECKED_IN --check-out--> CHECKED_OUT
 *               SCHEDULED --cancel----> CANCELLED
 */
import { and, asc, eq, gte, lte, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { getDb } from "@/db/client";
import { interviews, users, visitorDocuments, type Interview } from "@/db/schema";
import { config } from "@/lib/config";
import { todayInTimeZone } from "@/lib/dates";
import { badRequest, conflict, notFound } from "@/lib/errors";
import type { InterviewInput, InterviewUpdateInput } from "@/lib/validation";
import { recordAudit } from "@/services/audit.service";
import type { SessionUser } from "@/services/types";

export type InterviewView = Interview & {
  createdByName: string | null;
  checkInByName: string | null;
  checkOutByName: string | null;
  documentCount: number;
};

const creator = alias(users, "creator");
const checkInUser = alias(users, "check_in_user");
const checkOutUser = alias(users, "check_out_user");

function baseSelect() {
  return getDb()
    .select({
      interview: interviews,
      createdByName: creator.fullName,
      checkInByName: checkInUser.fullName,
      checkOutByName: checkOutUser.fullName,
      documentCount: sql<number>`(select count(*) from ${visitorDocuments} where ${visitorDocuments.interviewId} = ${interviews.id})`,
    })
    .from(interviews)
    .leftJoin(creator, eq(creator.id, interviews.createdBy))
    .leftJoin(checkInUser, eq(checkInUser.id, interviews.checkInBy))
    .leftJoin(checkOutUser, eq(checkOutUser.id, interviews.checkOutBy));
}

type Row = Awaited<ReturnType<ReturnType<typeof baseSelect>["execute"]>>[number];
const toView = (r: Row): InterviewView => ({
  ...r.interview,
  createdByName: r.createdByName,
  checkInByName: r.checkInByName,
  checkOutByName: r.checkOutByName,
  documentCount: Number(r.documentCount),
});

export async function listInterviews(from: string, to: string): Promise<InterviewView[]> {
  const rows = await baseSelect()
    .where(and(gte(interviews.visitDate, from), lte(interviews.visitDate, to)))
    .orderBy(asc(interviews.visitDate), asc(interviews.slotStart), asc(interviews.candidateName));
  return rows.map(toView);
}

export async function getInterview(id: number): Promise<InterviewView> {
  const [row] = await baseSelect().where(eq(interviews.id, id));
  if (!row) throw notFound("Interview not found.");
  return toView(row);
}

export async function createInterview(actor: SessionUser, input: InterviewInput): Promise<InterviewView> {
  const [created] = await getDb()
    .insert(interviews)
    .values({ ...input, createdBy: actor.id })
    .returning();
  await recordAudit(actor, "interview.created", "interview", created.id, {
    candidate: created.candidateName,
    date: created.visitDate,
    slot: `${created.slotStart}-${created.slotEnd}`,
  });
  return getInterview(created.id);
}

export async function updateInterview(actor: SessionUser, id: number, input: InterviewUpdateInput): Promise<InterviewView> {
  const current = await getInterview(id);
  if (current.status === "CANCELLED" || current.status === "CHECKED_OUT") {
    throw conflict(`A ${current.status === "CANCELLED" ? "cancelled" : "completed"} visit cannot be edited.`);
  }
  if (current.status === "CHECKED_IN" && input.visitDate && input.visitDate !== current.visitDate) {
    throw conflict("The visit date cannot be changed after the candidate has checked in.");
  }
  const slotStart = input.slotStart ?? current.slotStart;
  const slotEnd = input.slotEnd ?? current.slotEnd;
  if (slotEnd <= slotStart) {
    throw badRequest("End time must be after start time.", { slotEnd: "End time must be after start time" });
  }

  const changes = Object.fromEntries(Object.entries(input).filter(([, v]) => v !== undefined));
  await getDb()
    .update(interviews)
    .set({ ...changes, updatedAt: new Date().toISOString() })
    .where(eq(interviews.id, id));
  await recordAudit(actor, "interview.updated", "interview", id, changes);
  return getInterview(id);
}

export async function cancelInterview(actor: SessionUser, id: number): Promise<InterviewView> {
  const current = await getInterview(id);
  if (current.status !== "SCHEDULED") throw conflict("Only scheduled visits can be cancelled.");
  await getDb()
    .update(interviews)
    .set({ status: "CANCELLED", updatedAt: new Date().toISOString() })
    .where(eq(interviews.id, id));
  await recordAudit(actor, "interview.cancelled", "interview", id, { candidate: current.candidateName });
  return getInterview(id);
}

export async function deleteInterview(actor: SessionUser, id: number): Promise<void> {
  const current = await getInterview(id);
  const db = getDb();
  await db.delete(visitorDocuments).where(eq(visitorDocuments.interviewId, id));
  await db.delete(interviews).where(eq(interviews.id, id));
  await recordAudit(actor, "interview.deleted", "interview", id, {
    candidate: current.candidateName,
    date: current.visitDate,
  });
}

export async function checkIn(actor: SessionUser, id: number, now: Date = new Date()): Promise<InterviewView> {
  const current = await getInterview(id);
  if (current.status !== "SCHEDULED") {
    throw conflict(
      current.status === "CANCELLED" ? "This visit was cancelled." : "This candidate has already been checked in.",
    );
  }
  const today = todayInTimeZone(config.timeZone, now);
  if (current.visitDate !== today) {
    throw conflict(`Check-in is only allowed on the visit date (${current.visitDate}). Today is ${today}.`);
  }
  if (config.requireIdForCheckIn && current.documentCount === 0) {
    throw conflict("Upload the candidate's photo ID (PDF/image) or take a webcam photo before check-in.");
  }
  await getDb()
    .update(interviews)
    .set({ status: "CHECKED_IN", checkInAt: now.toISOString(), checkInBy: actor.id, updatedAt: now.toISOString() })
    .where(eq(interviews.id, id));
  await recordAudit(actor, "visit.checked_in", "interview", id, { candidate: current.candidateName });
  return getInterview(id);
}

export async function checkOut(actor: SessionUser, id: number, now: Date = new Date()): Promise<InterviewView> {
  const current = await getInterview(id);
  if (current.status !== "CHECKED_IN") throw conflict("Only checked-in candidates can be checked out.");
  await getDb()
    .update(interviews)
    .set({ status: "CHECKED_OUT", checkOutAt: now.toISOString(), checkOutBy: actor.id, updatedAt: now.toISOString() })
    .where(eq(interviews.id, id));
  await recordAudit(actor, "visit.checked_out", "interview", id, { candidate: current.candidateName });
  return getInterview(id);
}

/** Per-day counts for the calendar view. */
export async function countByDay(from: string, to: string) {
  const rows = await getDb()
    .select({
      date: interviews.visitDate,
      status: interviews.status,
      count: sql<number>`count(*)`,
    })
    .from(interviews)
    .where(and(gte(interviews.visitDate, from), lte(interviews.visitDate, to)))
    .groupBy(interviews.visitDate, interviews.status);
  return rows.map((r) => ({ ...r, count: Number(r.count) }));
}

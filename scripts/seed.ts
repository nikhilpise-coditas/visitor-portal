/**
 * Seed the database.
 *
 *   npm run db:seed        -> creates the Super Admin only (idempotent, safe in production)
 *   npm run db:seed:demo   -> also creates demo HR / Security users and sample interviews
 *
 * The Super Admin comes from SEED_SUPERADMIN_* env vars (defaults below).
 * An existing user is never modified, so re-running never resets a changed password.
 */
import "./load-env";
import { sql } from "drizzle-orm";
import { getClient, getDb } from "../src/db/client";
import { interviews } from "../src/db/schema";
import { config } from "../src/lib/config";
import { addDays, todayInTimeZone } from "../src/lib/dates";
import { createUser, ensureSuperAdmin, listUsers } from "../src/services/users.service";
import { addDocument } from "../src/services/documents.service";
import { toSessionUser } from "../src/services/auth.service";

export const DEMO_PASSWORD = "Demo@1234";

const DEMO_USERS = [
  { username: "hr.priya", fullName: "Priya Sharma", role: "HR", email: "priya.sharma@example.com" },
  { username: "hr.rahul", fullName: "Rahul Verma", role: "HR", email: "rahul.verma@example.com" },
  { username: "security.ramesh", fullName: "Ramesh Patil", role: "SECURITY", email: null },
  { username: "security.suresh", fullName: "Suresh Jadhav", role: "SECURITY", email: null },
] as const;

// Minimal valid PDF used as a sample "photo ID".
const SAMPLE_PDF = Buffer.from(
  "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n",
  "latin1",
);

async function seedDemo() {
  const existing = await listUsers();
  const byName = new Map(existing.map((u) => [u.username, u]));
  for (const u of DEMO_USERS) {
    if (byName.has(u.username)) continue;
    const created = await createUser(null, { ...u, email: u.email ?? null, password: DEMO_PASSWORD });
    byName.set(created.username, created);
    console.log(`[seed] demo user ${u.username} (${u.role})`);
  }

  const [{ count }] = await getDb().select({ count: sql<number>`count(*)` }).from(interviews);
  if (Number(count) > 0) {
    console.log("[seed] interviews already exist - skipping demo interviews");
    return;
  }

  const priya = byName.get("hr.priya")!;
  const rahul = byName.get("hr.rahul")!;
  const ramesh = toSessionUser({ ...byName.get("security.ramesh")!, role: "SECURITY" });
  const today = todayInTimeZone(config.timeZone);

  const rows = [
    { d: -1, name: "Ananya Kulkarni", pos: "Frontend Engineer", poc: priya, interviewer: "Amit Desai", s: "10:00", e: "11:00", done: true },
    { d: -1, name: "Rohan Mehta", pos: "QA Engineer", poc: rahul, interviewer: "Sneha Iyer", s: "14:00", e: "15:00", done: true },
    { d: 0, name: "Karan Singh", pos: "Backend Engineer", poc: priya, interviewer: "Amit Desai", s: "10:00", e: "11:00", inside: true },
    { d: 0, name: "Meera Nair", pos: "UI/UX Designer", poc: priya, interviewer: "Neha Gupta", s: "11:30", e: "12:30" },
    { d: 0, name: "Vikram Rao", pos: "DevOps Engineer", poc: rahul, interviewer: "Sanjay Kumar", s: "15:00", e: "16:00" },
    { d: 1, name: "Pooja Deshmukh", pos: "Data Analyst", poc: rahul, interviewer: "Sneha Iyer", s: "10:30", e: "11:30" },
    { d: 1, name: "Arjun Reddy", pos: "Mobile Developer", poc: priya, interviewer: "Neha Gupta", s: "16:00", e: "17:00" },
    { d: 3, name: "Sara Thomas", pos: "Project Manager", poc: priya, interviewer: "Sanjay Kumar", s: "12:00", e: "13:00" },
    { d: 7, name: "Nikita Joshi", pos: "Business Analyst", poc: rahul, interviewer: "Amit Desai", s: "09:30", e: "10:30" },
  ];

  const db = getDb();
  for (const r of rows) {
    const visitDate = addDays(today, r.d);
    const [iv] = await db
      .insert(interviews)
      .values({
        candidateName: r.name,
        candidatePhone: "+91 98765 4" + String(10000 + rows.indexOf(r)).slice(1),
        candidateEmail: r.name.toLowerCase().replace(/\s+/g, ".") + "@example.com",
        position: r.pos,
        pocName: r.poc.fullName,
        interviewerName: r.interviewer,
        visitDate,
        slotStart: r.s,
        slotEnd: r.e,
        createdBy: r.poc.id,
      })
      .returning();
    if (r.done || r.inside) {
      await addDocument(ramesh, iv.id, { kind: "ID_PDF", fileName: `${r.name} ID.pdf`, data: SAMPLE_PDF });
      const [sh, sm] = r.s.split(":").map(Number);
      const base = new Date(`${visitDate}T00:00:00`);
      const inAt = new Date(base.getTime() + (sh * 60 + sm - 10) * 60_000);
      const outAt = new Date(inAt.getTime() + 80 * 60_000);
      await db
        .update(interviews)
        .set({
          status: r.done ? "CHECKED_OUT" : "CHECKED_IN",
          checkInAt: inAt.toISOString(),
          checkInBy: ramesh.id,
          checkOutAt: r.done ? outAt.toISOString() : null,
          checkOutBy: r.done ? ramesh.id : null,
        })
        .where(sql`id = ${iv.id}`);
    }
  }
  console.log(`[seed] ${rows.length} demo interviews created around ${today}`);
}

async function main() {
  const username = process.env.SEED_SUPERADMIN_USERNAME || "nikhil.pise";
  const password = process.env.SEED_SUPERADMIN_PASSWORD || "nikhil@123";
  const fullName = process.env.SEED_SUPERADMIN_NAME || "Nikhil Pise";

  const { created } = await ensureSuperAdmin(username, password, fullName);
  console.log(created ? `[seed] Super Admin "${username}" created` : `[seed] Super Admin "${username}" already exists`);

  if (process.argv.includes("--demo")) await seedDemo();
  getClient().close();
}

main().catch((err) => {
  console.error("[seed] failed:", err);
  process.exit(1);
});

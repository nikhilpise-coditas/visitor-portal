/**
 * Database schema (single source of truth).
 *
 * After changing this file run `npm run db:generate` to create a new SQL migration
 * in /drizzle, then `npm run db:migrate` to apply it.
 */
import { sql } from "drizzle-orm";
import { blob, index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const ROLES = ["SUPER_ADMIN", "HR", "SECURITY"] as const;
export type Role = (typeof ROLES)[number];

export const INTERVIEW_STATUSES = ["SCHEDULED", "CHECKED_IN", "CHECKED_OUT", "CANCELLED"] as const;
export type InterviewStatus = (typeof INTERVIEW_STATUSES)[number];

export const DOCUMENT_KINDS = ["ID_PDF", "WEBCAM_PHOTO", "ID_IMAGE"] as const;
export type DocumentKind = (typeof DOCUMENT_KINDS)[number];

const now = sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`;

/** Portal users (staff who log in). */
export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  username: text("username").notNull().unique(),
  fullName: text("full_name").notNull(),
  email: text("email"),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ROLES }).notNull(),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  failedLogins: integer("failed_logins").notNull().default(0),
  lockedUntil: text("locked_until"),
  /** Incremented on password reset / deactivation to invalidate existing sessions. */
  sessionVersion: integer("session_version").notNull().default(1),
  lastLoginAt: text("last_login_at"),
  createdAt: text("created_at").notNull().default(now),
  updatedAt: text("updated_at").notNull().default(now),
});

/** Interview visits scheduled by HR and processed by Security. */
export const interviews = sqliteTable(
  "interviews",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    candidateName: text("candidate_name").notNull(),
    candidatePhone: text("candidate_phone"),
    candidateEmail: text("candidate_email"),
    position: text("position"),
    /** HR point of contact for this visit. */
    pocName: text("poc_name").notNull(),
    interviewerName: text("interviewer_name").notNull(),
    /** Local calendar date, YYYY-MM-DD. */
    visitDate: text("visit_date").notNull(),
    /** Local time HH:MM (24h). */
    slotStart: text("slot_start").notNull(),
    slotEnd: text("slot_end").notNull(),
    notes: text("notes"),
    status: text("status", { enum: INTERVIEW_STATUSES }).notNull().default("SCHEDULED"),
    checkInAt: text("check_in_at"),
    checkOutAt: text("check_out_at"),
    checkInBy: integer("check_in_by").references(() => users.id),
    checkOutBy: integer("check_out_by").references(() => users.id),
    createdBy: integer("created_by").notNull().references(() => users.id),
    createdAt: text("created_at").notNull().default(now),
    updatedAt: text("updated_at").notNull().default(now),
  },
  (t) => [index("interviews_visit_date_idx").on(t.visitDate)],
);

/** Photo IDs (PDF) and webcam photos uploaded by Security for a visit. */
export const visitorDocuments = sqliteTable(
  "visitor_documents",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    interviewId: integer("interview_id")
      .notNull()
      .references(() => interviews.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: DOCUMENT_KINDS }).notNull(),
    fileName: text("file_name").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    data: blob("data", { mode: "buffer" }).notNull(),
    uploadedBy: integer("uploaded_by").notNull().references(() => users.id),
    createdAt: text("created_at").notNull().default(now),
  },
  (t) => [index("visitor_documents_interview_idx").on(t.interviewId)],
);

/** Append-only log of important actions (visible to Super Admin). */
export const auditLogs = sqliteTable(
  "audit_logs",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    actorId: integer("actor_id").references(() => users.id),
    actorName: text("actor_name"),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id"),
    details: text("details"),
    createdAt: text("created_at").notNull().default(now),
  },
  (t) => [index("audit_logs_created_idx").on(t.createdAt)],
);

export type User = typeof users.$inferSelect;
export type Interview = typeof interviews.$inferSelect;
export type VisitorDocument = typeof visitorDocuments.$inferSelect;
export type AuditLog = typeof auditLogs.$inferSelect;

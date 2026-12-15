/**
 * Photo ID documents and webcam photos attached to a visit.
 * Files are stored in the database (no extra storage service needed on Vercel).
 * File type is verified from the file's magic bytes, not from the browser-supplied MIME type.
 */
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { interviews, users, visitorDocuments, type DocumentKind } from "@/db/schema";
import { config } from "@/lib/config";
import { badRequest, conflict, notFound } from "@/lib/errors";
import { recordAudit } from "@/services/audit.service";
import type { SessionUser } from "@/services/types";

export type DetectedType = { mime: string; ext: string };

export function detectFileType(buf: Buffer): DetectedType | null {
  if (buf.length >= 5 && buf.subarray(0, 5).toString("latin1") === "%PDF-") return { mime: "application/pdf", ext: "pdf" };
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return { mime: "image/png", ext: "png" };
  if (buf.length >= 12 && buf.subarray(0, 4).toString("latin1") === "RIFF" && buf.subarray(8, 12).toString("latin1") === "WEBP")
    return { mime: "image/webp", ext: "webp" };
  return null;
}

function safeFileName(name: string, ext: string) {
  const base = name.replace(/\.[^.]*$/, "").replace(/[^A-Za-z0-9._ -]/g, "_").trim().slice(0, 80) || "document";
  return `${base}.${ext}`;
}

export async function listDocuments(interviewId: number) {
  return getDb()
    .select({
      id: visitorDocuments.id,
      interviewId: visitorDocuments.interviewId,
      kind: visitorDocuments.kind,
      fileName: visitorDocuments.fileName,
      mimeType: visitorDocuments.mimeType,
      sizeBytes: visitorDocuments.sizeBytes,
      createdAt: visitorDocuments.createdAt,
      uploadedByName: users.fullName,
    })
    .from(visitorDocuments)
    .leftJoin(users, eq(users.id, visitorDocuments.uploadedBy))
    .where(eq(visitorDocuments.interviewId, interviewId))
    .orderBy(desc(visitorDocuments.id));
}

export async function addDocument(
  actor: SessionUser,
  interviewId: number,
  input: { kind: DocumentKind; fileName: string; data: Buffer },
) {
  const db = getDb();
  const [visit] = await db.select().from(interviews).where(eq(interviews.id, interviewId));
  if (!visit) throw notFound("Interview not found.");
  if (visit.status === "CANCELLED") throw conflict("Cannot attach documents to a cancelled visit.");

  if (input.data.length === 0) throw badRequest("The file is empty.");
  if (input.data.length > config.maxUploadBytes) {
    throw badRequest(`File is too large. Maximum size is ${Math.round(config.maxUploadBytes / 1024 / 1024)} MB.`);
  }
  const detected = detectFileType(input.data);
  if (!detected) throw badRequest("Unsupported file. Upload a PDF, JPG, PNG or WEBP file.");
  if (input.kind === "ID_PDF" && detected.mime !== "application/pdf") throw badRequest("Photo ID must be a PDF file.");
  if (input.kind !== "ID_PDF" && detected.mime === "application/pdf") throw badRequest("Expected an image, got a PDF.");

  const [doc] = await db
    .insert(visitorDocuments)
    .values({
      interviewId,
      kind: input.kind,
      fileName: safeFileName(input.fileName, detected.ext),
      mimeType: detected.mime,
      sizeBytes: input.data.length,
      data: input.data,
      uploadedBy: actor.id,
    })
    .returning({ id: visitorDocuments.id, fileName: visitorDocuments.fileName });
  await recordAudit(actor, "document.uploaded", "interview", interviewId, {
    documentId: doc.id,
    kind: input.kind,
    fileName: doc.fileName,
  });
  return doc;
}

export async function getDocumentFile(id: number) {
  const [doc] = await getDb().select().from(visitorDocuments).where(eq(visitorDocuments.id, id));
  if (!doc) throw notFound("Document not found.");
  return doc;
}

export async function deleteDocument(actor: SessionUser, interviewId: number, id: number) {
  const db = getDb();
  const [doc] = await db
    .select({ id: visitorDocuments.id, fileName: visitorDocuments.fileName })
    .from(visitorDocuments)
    .where(and(eq(visitorDocuments.id, id), eq(visitorDocuments.interviewId, interviewId)));
  if (!doc) throw notFound("Document not found.");
  await db.delete(visitorDocuments).where(eq(visitorDocuments.id, id));
  await recordAudit(actor, "document.deleted", "interview", interviewId, { documentId: id, fileName: doc.fileName });
}

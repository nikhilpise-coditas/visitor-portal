/**
 * GET    /api/interviews/:id/documents/:docId  (Security, Admin) - view / download the file
 * DELETE /api/interviews/:id/documents/:docId  (Admin only)      - remove a wrong upload
 */
import { notFound } from "@/lib/errors";
import { json, parseId, withAuth } from "@/lib/api";
import { deleteDocument, getDocumentFile } from "@/services/documents.service";

type P = { id: string; docId: string };

export const GET = withAuth<P>("document:view", async (req, _user, { id, docId }) => {
  const doc = await getDocumentFile(parseId(docId));
  if (doc.interviewId !== parseId(id)) throw notFound("Document not found.");
  const download = req.nextUrl.searchParams.get("download") === "1";
  return new Response(new Uint8Array(doc.data), {
    headers: {
      "Content-Type": doc.mimeType,
      "Content-Length": String(doc.sizeBytes),
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${doc.fileName.replace(/"/g, "")}"`,
      "Cache-Control": "private, no-store",
      // File type was verified from magic bytes on upload; nosniff stops the browser guessing otherwise.
      "X-Content-Type-Options": "nosniff",
    },
  });
});

export const DELETE = withAuth<P>("document:delete", async (_req, user, { id, docId }) => {
  await deleteDocument(user, parseId(id), parseId(docId));
  return json({ ok: true });
});

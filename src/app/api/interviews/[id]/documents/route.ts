/**
 * GET  /api/interviews/:id/documents  (Security, Admin) - list attached ID documents / photos
 * POST /api/interviews/:id/documents  (Security, Admin) - multipart upload: fields `kind` + `file`
 *      kind = ID_PDF | ID_IMAGE | WEBCAM_PHOTO
 */
import { z } from "zod";
import { DOCUMENT_KINDS } from "@/db/schema";
import { badRequest } from "@/lib/errors";
import { json, parseId, withAuth } from "@/lib/api";
import { addDocument, listDocuments } from "@/services/documents.service";

type P = { id: string };

export const GET = withAuth<P>("document:view", async (_req, _user, { id }) =>
  json({ documents: await listDocuments(parseId(id)) }),
);

export const POST = withAuth<P>("document:upload", async (req, user, { id }) => {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    throw badRequest("Upload must be multipart/form-data.");
  }
  const kind = z.enum(DOCUMENT_KINDS).safeParse(form.get("kind"));
  if (!kind.success) throw badRequest("Invalid document kind.");
  const file = form.get("file");
  if (!(file instanceof File)) throw badRequest("No file received.");
  const data = Buffer.from(await file.arrayBuffer());
  const doc = await addDocument(user, parseId(id), { kind: kind.data, fileName: file.name || "document", data });
  return json({ document: doc }, 201);
});

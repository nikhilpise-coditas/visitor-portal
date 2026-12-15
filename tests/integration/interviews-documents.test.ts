import { beforeAll, describe, expect, it } from "vitest";
import {
  cancelInterview,
  checkIn,
  checkOut,
  countByDay,
  createInterview,
  deleteInterview,
  getInterview,
  listInterviews,
  updateInterview,
} from "@/services/interviews.service";
import { addDocument, deleteDocument, detectFileType, getDocumentFile, listDocuments } from "@/services/documents.service";
import { addDays, todayInTimeZone } from "@/lib/dates";
import { AppError } from "@/lib/errors";
import { JPEG, makeUser, PDF, PNG } from "../helpers";

const NOW = new Date();
const TODAY = todayInTimeZone("Asia/Kolkata", NOW);

async function expectAppError(p: Promise<unknown>, status: number, msg?: RegExp) {
  const err = await p.then(() => null, (e) => e);
  expect(err).toBeInstanceOf(AppError);
  expect((err as AppError).status).toBe(status);
  if (msg) expect((err as AppError).message).toMatch(msg);
}

let hr: Awaited<ReturnType<typeof makeUser>>;
let sec: Awaited<ReturnType<typeof makeUser>>;
let admin: Awaited<ReturnType<typeof makeUser>>;

const input = (over: Record<string, unknown> = {}) => ({
  candidateName: "Asha Patil",
  candidatePhone: null,
  candidateEmail: null,
  position: "Engineer",
  pocName: "HR Person",
  interviewerName: "Amit Desai",
  visitDate: TODAY,
  slotStart: "10:00",
  slotEnd: "11:00",
  notes: null,
  ...over,
});

beforeAll(async () => {
  hr = await makeUser("HR");
  sec = await makeUser("SECURITY");
  admin = await makeUser("SUPER_ADMIN");
});

describe("scheduling", () => {
  it("HR creates an interview and it appears in the day list with creator name", async () => {
    const iv = await createInterview(hr, input());
    expect(iv.status).toBe("SCHEDULED");
    expect(iv.createdByName).toBe(hr.fullName);
    const list = await listInterviews(TODAY, TODAY);
    expect(list.map((i) => i.id)).toContain(iv.id);
  });

  it("lists are sorted by date then slot and filtered by range", async () => {
    const tomorrow = addDays(TODAY, 1);
    await createInterview(hr, input({ candidateName: "Late", slotStart: "16:00", slotEnd: "17:00", visitDate: tomorrow }));
    await createInterview(hr, input({ candidateName: "Early", slotStart: "09:00", slotEnd: "09:30", visitDate: tomorrow }));
    const list = await listInterviews(tomorrow, tomorrow);
    expect(list.map((i) => i.candidateName)).toEqual(["Early", "Late"]);
    const counts = await countByDay(tomorrow, tomorrow);
    expect(counts.reduce((s, c) => s + c.count, 0)).toBe(2);
  });

  it("updates details but validates the time slot", async () => {
    const iv = await createInterview(hr, input());
    const up = await updateInterview(hr, iv.id, { interviewerName: "Neha Gupta" });
    expect(up.interviewerName).toBe("Neha Gupta");
    await expectAppError(updateInterview(hr, iv.id, { slotEnd: "09:00" }), 400);
  });

  it("cancels only scheduled visits and blocks editing a cancelled visit", async () => {
    const iv = await createInterview(hr, input());
    const c = await cancelInterview(hr, iv.id);
    expect(c.status).toBe("CANCELLED");
    await expectAppError(cancelInterview(hr, iv.id), 409);
    await expectAppError(updateInterview(hr, iv.id, { notes: "x" }), 409);
    await expectAppError(checkIn(sec, iv.id, NOW), 409, /cancelled/i);
  });

  it("returns 404 for unknown visits", async () => {
    await expectAppError(getInterview(999999), 404);
  });
});

describe("gate check-in / check-out", () => {
  it("requires a photo ID before check-in", async () => {
    const iv = await createInterview(hr, input());
    await expectAppError(checkIn(sec, iv.id, NOW), 409, /photo ID/i);
  });

  it("only allows check-in on the visit date", async () => {
    const iv = await createInterview(hr, input({ visitDate: addDays(TODAY, 2) }));
    await addDocument(sec, iv.id, { kind: "ID_PDF", fileName: "id.pdf", data: PDF });
    await expectAppError(checkIn(sec, iv.id, NOW), 409, /visit date/i);
  });

  it("full flow: upload ID -> check in -> check out, recording who and when", async () => {
    const iv = await createInterview(hr, input());
    await addDocument(sec, iv.id, { kind: "WEBCAM_PHOTO", fileName: "cam.jpg", data: JPEG });
    const inside = await checkIn(sec, iv.id, NOW);
    expect(inside.status).toBe("CHECKED_IN");
    expect(inside.checkInByName).toBe(sec.fullName);
    expect(inside.checkInAt).toBe(NOW.toISOString());
    await expectAppError(checkIn(sec, iv.id, NOW), 409, /already/i);

    const later = new Date(NOW.getTime() + 3600_000);
    const out = await checkOut(sec, iv.id, later);
    expect(out.status).toBe("CHECKED_OUT");
    expect(out.checkOutAt).toBe(later.toISOString());
    expect(out.checkOutByName).toBe(sec.fullName);
    await expectAppError(checkOut(sec, iv.id, later), 409);
    await expectAppError(updateInterview(hr, iv.id, { notes: "late edit" }), 409);
  });

  it("cannot check out someone who never checked in", async () => {
    const iv = await createInterview(hr, input());
    await expectAppError(checkOut(sec, iv.id, NOW), 409);
  });

  it("visit date cannot move after check-in", async () => {
    const iv = await createInterview(hr, input());
    await addDocument(sec, iv.id, { kind: "ID_PDF", fileName: "id.pdf", data: PDF });
    await checkIn(sec, iv.id, NOW);
    await expectAppError(updateInterview(hr, iv.id, { visitDate: addDays(TODAY, 1) }), 409);
  });
});

describe("documents", () => {
  it("detects file types from magic bytes", () => {
    expect(detectFileType(PDF)?.mime).toBe("application/pdf");
    expect(detectFileType(PNG)?.mime).toBe("image/png");
    expect(detectFileType(JPEG)?.mime).toBe("image/jpeg");
    expect(detectFileType(Buffer.from("<html>"))).toBeNull();
  });

  it("rejects disguised, empty, oversized and mismatched files", async () => {
    const iv = await createInterview(hr, input());
    await expectAppError(addDocument(sec, iv.id, { kind: "ID_PDF", fileName: "evil.pdf", data: Buffer.from("<script>alert(1)</script>") }), 400);
    await expectAppError(addDocument(sec, iv.id, { kind: "ID_PDF", fileName: "empty.pdf", data: Buffer.alloc(0) }), 400);
    await expectAppError(addDocument(sec, iv.id, { kind: "ID_PDF", fileName: "photo.pdf", data: PNG }), 400, /PDF/);
    await expectAppError(addDocument(sec, iv.id, { kind: "WEBCAM_PHOTO", fileName: "x.jpg", data: PDF }), 400);
    const big = Buffer.concat([PDF, Buffer.alloc(3 * 1024 * 1024)]);
    await expectAppError(addDocument(sec, iv.id, { kind: "ID_PDF", fileName: "big.pdf", data: big }), 400, /too large/);
  });

  it("stores, lists, serves and deletes documents with a sanitised file name", async () => {
    const iv = await createInterview(hr, input());
    const doc = await addDocument(sec, iv.id, { kind: "ID_PDF", fileName: '../../etc/"passwd".pdf', data: PDF });
    expect(doc.fileName).not.toMatch(/[\/"]/);
    const list = await listDocuments(iv.id);
    expect(list).toHaveLength(1);
    expect(list[0].uploadedByName).toBe(sec.fullName);
    const file = await getDocumentFile(doc.id);
    expect(Buffer.from(file.data).equals(PDF)).toBe(true);
    expect((await getInterview(iv.id)).documentCount).toBe(1);
    await deleteDocument(admin, iv.id, doc.id);
    expect(await listDocuments(iv.id)).toHaveLength(0);
  });

  it("blocks uploads to cancelled visits", async () => {
    const iv = await createInterview(hr, input());
    await cancelInterview(hr, iv.id);
    await expectAppError(addDocument(sec, iv.id, { kind: "ID_PDF", fileName: "id.pdf", data: PDF }), 409);
  });

  it("deleting a visit removes its documents", async () => {
    const iv = await createInterview(hr, input());
    const doc = await addDocument(sec, iv.id, { kind: "ID_PDF", fileName: "id.pdf", data: PDF });
    await deleteInterview(admin, iv.id);
    await expectAppError(getDocumentFile(doc.id), 404);
  });
});

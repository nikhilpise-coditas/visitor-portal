"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DocumentKind } from "@/db/schema";
import { api, ApiClientError } from "@/lib/client-api";
import { formatDateTime } from "@/lib/dates";
import { Modal, Spinner } from "@/components/ui";
import { WebcamCapture } from "./WebcamCapture";

type Doc = {
  id: number;
  kind: DocumentKind;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
  uploadedByName: string | null;
};

const KIND_LABEL: Record<DocumentKind, string> = {
  ID_PDF: "Photo ID (PDF)",
  ID_IMAGE: "Photo ID (image)",
  WEBCAM_PHOTO: "Webcam photo",
};

const MAX_MB = 3;

/** Photo ID upload (PDF / image) + webcam capture for Security and Super Admin. */
export function DocumentsPanel({
  interviewId,
  canUpload,
  canDelete,
  disabled,
  onChange,
}: {
  interviewId: number;
  canUpload: boolean;
  canDelete: boolean;
  disabled?: boolean;
  onChange?: () => void;
}) {
  const [docs, setDocs] = useState<Doc[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [camera, setCamera] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      const d = await api<{ documents: Doc[] }>(`/api/interviews/${interviewId}/documents`);
      setDocs(d.documents);
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Could not load documents.");
    }
  }, [interviewId]);

  useEffect(() => {
    load();
  }, [load]);

  async function upload(file: Blob, fileName: string, kind: DocumentKind) {
    setError(null);
    setNotice(null);
    if (file.size > MAX_MB * 1024 * 1024) {
      setError(`File is too large. Maximum size is ${MAX_MB} MB.`);
      return;
    }
    setBusy(true);
    try {
      const form = new FormData();
      form.append("kind", kind);
      form.append("file", file, fileName);
      await api(`/api/interviews/${interviewId}/documents`, { method: "POST", body: form });
      setNotice(`${KIND_LABEL[kind]} saved.`);
      await load();
      onChange?.();
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Upload failed.");
      throw e;
    } finally {
      setBusy(false);
    }
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const kind: DocumentKind = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf") ? "ID_PDF" : "ID_IMAGE";
    await upload(file, file.name, kind).catch(() => undefined);
  }

  async function remove(doc: Doc) {
    if (!confirm(`Delete "${doc.fileName}"? This cannot be undone.`)) return;
    try {
      await api(`/api/interviews/${interviewId}/documents/${doc.id}`, { method: "DELETE" });
      await load();
      onChange?.();
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Delete failed.");
    }
  }

  return (
    <div className="card">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">Photo ID & photo</h2>
          <p className="text-xs text-grey1">PDF, JPG, PNG or WEBP · max {MAX_MB} MB</p>
        </div>
        {canUpload && !disabled && (
          <div className="flex flex-wrap gap-2">
            <input ref={fileRef} type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="hidden" onChange={onFile} data-testid="id-file-input" />
            <button className="btn-secondary btn-sm" onClick={() => fileRef.current?.click()} disabled={busy}>
              ⇪ Upload ID (PDF / image)
            </button>
            <button className="btn-primary btn-sm" onClick={() => setCamera(true)} disabled={busy}>
              ◉ Take photo
            </button>
          </div>
        )}
      </div>

      {notice && <p className="alert-success mb-3">{notice}</p>}
      {error && <p className="alert-error mb-3">{error}</p>}
      {busy && <Spinner label="Uploading..." />}

      {docs === null ? (
        <Spinner />
      ) : docs.length === 0 ? (
        <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">No ID captured yet.{canUpload && !disabled ? " Upload the candidate's photo ID or take a photo before check-in." : ""}</p>
      ) : (
        <ul className="grid gap-3 xl:grid-cols-2">
          {docs.map((d) => {
            const url = `/api/interviews/${interviewId}/documents/${d.id}`;
            return (
              <li key={d.id} className="flex gap-3 rounded-lg border border-grey2 p-3">
                <a href={url} target="_blank" rel="noreferrer" className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md bg-grey3 text-xs font-bold text-grey1">
                  {d.mimeType.startsWith("image/") ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={url} alt={d.fileName} className="h-full w-full object-cover" />
                  ) : (
                    "PDF"
                  )}
                </a>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="truncate font-medium">{KIND_LABEL[d.kind]}</p>
                  <p className="truncate text-xs text-grey1">{d.fileName} · {(d.sizeBytes / 1024).toFixed(0)} KB</p>
                  <p className="text-xs text-grey1">
                    {formatDateTime(d.createdAt)} by {d.uploadedByName ?? "—"}
                  </p>
                  <div className="mt-1 flex gap-3 text-xs">
                    <a className="text-violet underline" href={url} target="_blank" rel="noreferrer">
                      View
                    </a>
                    <a className="text-violet underline" href={`${url}?download=1`}>
                      Download
                    </a>
                    {canDelete && (
                      <button className="text-torch underline" onClick={() => remove(d)}>
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {camera && (
        <Modal title="Take candidate photo" onClose={() => setCamera(false)}>
          <WebcamCapture
            onClose={() => setCamera(false)}
            onCapture={(blob) => upload(blob, `webcam-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.jpg`, "WEBCAM_PHOTO")}
          />
        </Modal>
      )}
    </div>
  );
}

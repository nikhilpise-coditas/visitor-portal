"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import type { Role } from "@/db/schema";
import { api, ApiClientError } from "@/lib/client-api";
import { formatDateLong, formatDateTime, formatTime12, todayLocal } from "@/lib/dates";
import { can } from "@/lib/permissions";
import type { InterviewView } from "@/services/interviews.service";
import { PageHeader, StatusBadge } from "@/components/ui";
import { DocumentsPanel } from "./DocumentsPanel";

export function InterviewDetail({ initial, role, saved }: { initial: InterviewView; role: Role; saved?: boolean }) {
  const router = useRouter();
  const [iv, setIv] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(saved ? "Interview saved." : null);
  const [busy, setBusy] = useState(false);

  const canCheck = can(role, "visit:check");
  const isToday = iv.visitDate === todayLocal();

  const refresh = useCallback(async () => {
    const d = await api<{ interview: InterviewView }>(`/api/interviews/${iv.id}`);
    setIv(d.interview);
  }, [iv.id]);

  async function run(path: string, msg: string, method = "POST") {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const d = await api<{ interview: InterviewView }>(`/api/interviews/${iv.id}${path}`, { method });
      setIv(d.interview);
      setNotice(msg);
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirm(`Permanently delete the visit for ${iv.candidateName}, including uploaded IDs? This cannot be undone.`)) return;
    setBusy(true);
    try {
      await api(`/api/interviews/${iv.id}`, { method: "DELETE" });
      router.push(`/dashboard?date=${iv.visitDate}`);
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Delete failed.");
      setBusy(false);
    }
  }

  const rows: [string, React.ReactNode][] = [
    ["Date", formatDateLong(iv.visitDate)],
    ["Time slot", `${formatTime12(iv.slotStart)} – ${formatTime12(iv.slotEnd)}`],
    ["Position", iv.position || "—"],
    ["HR POC", iv.pocName],
    ["Interviewer", iv.interviewerName],
    ["Phone", iv.candidatePhone || "—"],
    ["Email", iv.candidateEmail || "—"],
    ["Notes", iv.notes ? <span className="whitespace-pre-wrap">{iv.notes}</span> : "—"],
    ["Scheduled by", `${iv.createdByName ?? "—"} on ${formatDateTime(iv.createdAt)}`],
  ];

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title={iv.candidateName}
        subtitle={
          <span className="flex items-center gap-2">
            <StatusBadge status={iv.status} /> Visit #{iv.id}
          </span>
        }
        actions={
          <>
            <Link href={`/dashboard?date=${iv.visitDate}`} className="btn-ghost btn-sm">
              ← Day view
            </Link>
            {can(role, "interview:update") && (iv.status === "SCHEDULED" || iv.status === "CHECKED_IN") && (
              <Link href={`/interviews/${iv.id}/edit`} className="btn-secondary btn-sm">
                Edit
              </Link>
            )}
            {can(role, "interview:cancel") && iv.status === "SCHEDULED" && (
              <button
                className="btn-ghost btn-sm text-torch"
                disabled={busy}
                onClick={() => confirm(`Cancel the visit for ${iv.candidateName}?`) && run("/cancel", "Visit cancelled.")}
              >
                Cancel visit
              </button>
            )}
            {can(role, "interview:delete") && (
              <button className="btn-danger btn-sm" disabled={busy} onClick={remove}>
                Delete
              </button>
            )}
          </>
        }
      />

      {notice && <p className="alert-success mb-4">{notice}</p>}
      {error && (
        <p className="alert-error mb-4" role="alert">
          {error}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <div className="card">
            <h2 className="mb-3 text-lg font-semibold">Visit details</h2>
            <dl className="divide-y divide-grey2 text-sm">
              {rows.map(([k, v]) => (
                <div key={k} className="grid grid-cols-3 gap-2 py-2">
                  <dt className="text-grey1">{k}</dt>
                  <dd className="col-span-2">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          {can(role, "document:view") && (
            <DocumentsPanel
              interviewId={iv.id}
              canUpload={can(role, "document:upload")}
              canDelete={can(role, "document:delete")}
              disabled={iv.status === "CANCELLED"}
              onChange={refresh}
            />
          )}
        </div>

        <div className="space-y-6 lg:col-span-2">
          <div className="card">
            <h2 className="mb-4 text-lg font-semibold">Gate entry</h2>
            <ol className="relative space-y-5 border-l-2 border-grey2 pl-5 text-sm">
              <li>
                <span className={`absolute -left-[7px] mt-1 h-3 w-3 rounded-full ${iv.checkInAt ? "bg-green-500" : "bg-grey2"}`} />
                <p className="font-semibold">Check-in</p>
                <p className="text-grey1">{iv.checkInAt ? `${formatDateTime(iv.checkInAt)} · by ${iv.checkInByName ?? "—"}` : "Not yet"}</p>
              </li>
              <li>
                <span className={`absolute -left-[7px] mt-1 h-3 w-3 rounded-full ${iv.checkOutAt ? "bg-grey1" : "bg-grey2"}`} />
                <p className="font-semibold">Check-out</p>
                <p className="text-grey1">{iv.checkOutAt ? `${formatDateTime(iv.checkOutAt)} · by ${iv.checkOutByName ?? "—"}` : "Not yet"}</p>
              </li>
            </ol>

            {canCheck && iv.status === "SCHEDULED" && (
              <div className="mt-5 space-y-2">
                {!isToday && <p className="alert-info">Check-in opens on the visit date ({iv.visitDate}).</p>}
                {isToday && iv.documentCount === 0 && <p className="alert-warning">Capture the photo ID first (upload or webcam).</p>}
                <button
                  className="btn-success w-full py-3"
                  disabled={busy || !isToday || iv.documentCount === 0}
                  onClick={() => run("/check-in", `${iv.candidateName} checked in.`)}
                >
                  Check in now
                </button>
              </div>
            )}
            {canCheck && iv.status === "CHECKED_IN" && (
              <button className="btn-danger mt-5 w-full py-3" disabled={busy} onClick={() => run("/check-out", `${iv.candidateName} checked out.`)}>
                Check out now
              </button>
            )}
            {iv.status === "CANCELLED" && <p className="alert-error mt-5">This visit was cancelled.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

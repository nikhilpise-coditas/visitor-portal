"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { InterviewStatus, Role } from "@/db/schema";
import { api, ApiClientError } from "@/lib/client-api";
import { addDays, formatClock, formatDateLong, formatTime12, isValidDateString, todayLocal } from "@/lib/dates";
import { can } from "@/lib/permissions";
import type { InterviewView } from "@/services/interviews.service";
import { EmptyState, PageHeader, Spinner, StatCard, StatusBadge } from "@/components/ui";

type Filter = "ALL" | InterviewStatus;

export function DayView({ role, initialDate }: { role: Role; initialDate?: string }) {
  const [date, setDate] = useState(initialDate && isValidDateString(initialDate) ? initialDate : todayLocal());
  const [items, setItems] = useState<InterviewView[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");

  const isToday = date === todayLocal();
  const canCheck = can(role, "visit:check");
  const canCreate = can(role, "interview:create");
  const canEdit = can(role, "interview:update");

  const load = useCallback(async () => {
    try {
      const data = await api<{ interviews: InterviewView[] }>(`/api/interviews?from=${date}&to=${date}`);
      setItems(data.interviews);
      setError(null);
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Could not load visits.");
    }
  }, [date]);

  useEffect(() => {
    setItems(null);
    load();
    // Keep ?date= in the address bar (shareable/bookmarkable) without a server round trip.
    window.history.replaceState(null, "", `/dashboard?date=${date}`);
    // Keep the gate view fresh: re-poll every 60s while on today's date.
    if (date !== todayLocal()) return;
    const t = setInterval(load, 60_000);
    return () => clearInterval(t);
  }, [date, load]);

  async function act(iv: InterviewView, action: "check-in" | "check-out") {
    setBusyId(iv.id);
    setNotice(null);
    try {
      await api(`/api/interviews/${iv.id}/${action}`, { method: "POST" });
      setNotice(`${iv.candidateName} ${action === "check-in" ? "checked in" : "checked out"} successfully.`);
      await load();
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Action failed.");
    } finally {
      setBusyId(null);
    }
  }

  /** Role-aware action buttons for one visit (shared by table and mobile cards). */
  function renderActions(iv: InterviewView) {
    return (
      <>
        {canCheck && iv.status === "SCHEDULED" && isToday &&
          (iv.documentCount > 0 ? (
            <button className="btn-success btn-sm" disabled={busyId === iv.id} onClick={() => act(iv, "check-in")}>
              Check in
            </button>
          ) : (
            <Link href={`/interviews/${iv.id}`} className="btn-primary btn-sm">
              Verify ID & check in
            </Link>
          ))}
        {canCheck && iv.status === "CHECKED_IN" && (
          <button className="btn-danger btn-sm" disabled={busyId === iv.id} onClick={() => act(iv, "check-out")}>
            Check out
          </button>
        )}
        {canEdit && (iv.status === "SCHEDULED" || iv.status === "CHECKED_IN") && (
          <Link href={`/interviews/${iv.id}/edit`} className="btn-ghost btn-sm">
            Edit
          </Link>
        )}
        <Link href={`/interviews/${iv.id}`} className="btn-ghost btn-sm">
          Open
        </Link>
      </>
    );
  }

  const stats = useMemo(() => {
    const s = { total: 0, SCHEDULED: 0, CHECKED_IN: 0, CHECKED_OUT: 0, CANCELLED: 0 };
    for (const i of items ?? []) {
      s.total++;
      s[i.status]++;
    }
    return s;
  }, [items]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (items ?? []).filter(
      (i) =>
        (filter === "ALL" || i.status === filter) &&
        (!q || [i.candidateName, i.interviewerName, i.pocName, i.position ?? ""].some((v) => v.toLowerCase().includes(q))),
    );
  }, [items, search, filter]);

  return (
    <div>
      <PageHeader
        title={isToday ? "Today's visitors" : "Day view"}
        subtitle={formatDateLong(date)}
        actions={
          <>
            <button className="btn-ghost btn-sm" onClick={() => setDate(addDays(date, -1))} aria-label="Previous day">
              ← Prev
            </button>
            <button className="btn-secondary btn-sm" onClick={() => setDate(todayLocal())} disabled={isToday}>
              Today
            </button>
            <button className="btn-ghost btn-sm" onClick={() => setDate(addDays(date, 1))} aria-label="Next day">
              Next →
            </button>
            <input
              type="date"
              className="input w-auto py-1.5"
              value={date}
              onChange={(e) => e.target.value && setDate(e.target.value)}
              aria-label="Pick a date"
            />
            {canCreate && (
              <Link href={`/interviews/new?date=${date}`} className="btn-primary btn-sm">
                + Schedule interview
              </Link>
            )}
          </>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Total visits" value={stats.total} accent="bg-violet" />
        <StatCard label="Expected" value={stats.SCHEDULED} accent="bg-turquoise" />
        <StatCard label="Inside office" value={stats.CHECKED_IN} accent="bg-green-500" />
        <StatCard label="Checked out" value={stats.CHECKED_OUT} accent="bg-grey1" />
        <StatCard label="Cancelled" value={stats.CANCELLED} accent="bg-torch" />
      </div>

      {notice && <p className="alert-success mb-4">{notice}</p>}
      {error && (
        <p className="alert-error mb-4" role="alert">
          {error}
        </p>
      )}

      <div className="card p-0">
        <div className="flex flex-wrap items-center gap-3 border-b border-grey2 p-4">
          <input
            className="input max-w-xs"
            placeholder="Search candidate, interviewer, POC..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select className="input w-auto" value={filter} onChange={(e) => setFilter(e.target.value as Filter)} aria-label="Filter by status">
            <option value="ALL">All statuses</option>
            <option value="SCHEDULED">Expected</option>
            <option value="CHECKED_IN">Checked in</option>
            <option value="CHECKED_OUT">Checked out</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
          <span className="ml-auto text-xs text-grey1">{visible.length} shown</span>
        </div>

        {items === null ? (
          <div className="px-4">
            <Spinner />
          </div>
        ) : visible.length === 0 ? (
          <div className="p-4">
            <EmptyState title={items.length ? "No visits match your filters" : "No interviews scheduled for this day"}>
              {canCreate && !items.length && (
                <Link className="text-violet underline" href={`/interviews/new?date=${date}`}>
                  Schedule one now
                </Link>
              )}
            </EmptyState>
          </div>
        ) : (
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[860px] text-sm">
              <thead className="table-head">
                <tr>
                  <th className="px-4 py-3">Time slot</th>
                  <th className="px-4 py-3">Candidate</th>
                  <th className="px-4 py-3">HR POC</th>
                  <th className="px-4 py-3">Interviewer</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">In / Out</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-grey2">
                {visible.map((iv) => (
                  <tr key={iv.id} className="align-middle hover:bg-grey3/60" data-testid={`visit-${iv.id}`}>
                    <td className="whitespace-nowrap px-4 py-3 font-medium">
                      {formatTime12(iv.slotStart)} – {formatTime12(iv.slotEnd)}
                    </td>
                    <td className="px-4 py-3">
                      <Link href={`/interviews/${iv.id}`} className="font-semibold text-ink hover:text-violet">
                        {iv.candidateName}
                      </Link>
                      <p className="text-xs text-grey1">{iv.position || "—"}</p>
                    </td>
                    <td className="px-4 py-3">{iv.pocName}</td>
                    <td className="px-4 py-3">{iv.interviewerName}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={iv.status} />
                      {canCheck && iv.status === "SCHEDULED" && iv.documentCount === 0 && (
                        <p className="mt-1 text-xs text-amber-700">ID not captured</p>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-grey1">
                      <div>In: {formatClock(iv.checkInAt)}</div>
                      <div>Out: {formatClock(iv.checkOutAt)}</div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">{renderActions(iv)}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Phones / small tablets: one card per visit so actions are always visible (gate use). */}
        {items !== null && visible.length > 0 && (
          <ul className="divide-y divide-grey2 md:hidden">
            {visible.map((iv) => (
              <li key={iv.id} className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link href={`/interviews/${iv.id}`} className="font-semibold">
                      {iv.candidateName}
                    </Link>
                    <p className="text-xs text-grey1">
                      {formatTime12(iv.slotStart)} – {formatTime12(iv.slotEnd)} · {iv.position || "—"}
                    </p>
                  </div>
                  <StatusBadge status={iv.status} />
                </div>
                <p className="text-xs text-grey1">
                  POC: {iv.pocName} · Interviewer: {iv.interviewerName}
                  <br />
                  In: {formatClock(iv.checkInAt)} · Out: {formatClock(iv.checkOutAt)}
                  {canCheck && iv.status === "SCHEDULED" && iv.documentCount === 0 && <span className="text-amber-700"> · ID not captured</span>}
                </p>
                <div className="flex flex-wrap gap-2">{renderActions(iv)}</div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

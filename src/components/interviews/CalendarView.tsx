"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { Role } from "@/db/schema";
import { api, ApiClientError } from "@/lib/client-api";
import { addMonths, formatMonthYear, formatTime12, monthGrid, monthRange, todayLocal } from "@/lib/dates";
import { can } from "@/lib/permissions";
import type { InterviewView } from "@/services/interviews.service";
import { PageHeader, Spinner } from "@/components/ui";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const DOT: Record<InterviewView["status"], string> = {
  SCHEDULED: "bg-turquoise",
  CHECKED_IN: "bg-green-500",
  CHECKED_OUT: "bg-grey1",
  CANCELLED: "bg-torch",
};

export function CalendarView({ role }: { role: Role }) {
  const today = todayLocal();
  const [month, setMonth] = useState(today.slice(0, 8) + "01");
  const [items, setItems] = useState<InterviewView[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const { from, to } = monthRange(month);
    let cancelled = false;
    setItems(null);
    api<{ interviews: InterviewView[] }>(`/api/interviews?from=${from}&to=${to}`)
      .then((d) => !cancelled && (setItems(d.interviews), setError(null)))
      .catch((e) => !cancelled && setError(e instanceof ApiClientError ? e.message : "Could not load calendar."));
    return () => {
      cancelled = true;
    };
  }, [month]);

  const byDate = useMemo(() => {
    const map = new Map<string, InterviewView[]>();
    for (const i of items ?? []) map.set(i.visitDate, [...(map.get(i.visitDate) ?? []), i]);
    return map;
  }, [items]);

  const weeks = monthGrid(month);
  const monthPrefix = month.slice(0, 7);
  const activeCount = (items ?? []).filter((i) => i.status !== "CANCELLED").length;

  return (
    <div>
      <PageHeader
        title="Calendar"
        subtitle={`${formatMonthYear(month)} · ${activeCount} interview${activeCount === 1 ? "" : "s"} scheduled`}
        actions={
          <>
            <button className="btn-ghost btn-sm" onClick={() => setMonth(addMonths(month, -1))}>
              ← Prev
            </button>
            <button className="btn-secondary btn-sm" onClick={() => setMonth(today.slice(0, 8) + "01")}>
              This month
            </button>
            <button className="btn-ghost btn-sm" onClick={() => setMonth(addMonths(month, 1))}>
              Next →
            </button>
            {can(role, "interview:create") && (
              <Link href="/interviews/new" className="btn-primary btn-sm">
                + Schedule interview
              </Link>
            )}
          </>
        }
      />

      {error && <p className="alert-error mb-4">{error}</p>}

      <div className="mb-3 flex flex-wrap gap-4 text-xs text-grey1">
        {(
          [
            ["Expected", "SCHEDULED"],
            ["Checked in", "CHECKED_IN"],
            ["Checked out", "CHECKED_OUT"],
            ["Cancelled", "CANCELLED"],
          ] as const
        ).map(([label, s]) => (
          <span key={s} className="flex items-center gap-1.5">
            <span className={`h-2.5 w-2.5 rounded-full ${DOT[s]}`} /> {label}
          </span>
        ))}
      </div>

      <div className="card overflow-x-auto p-0">
        {items === null && !error ? (
          <div className="px-4">
            <Spinner />
          </div>
        ) : (
          <div className="min-w-[720px]">
            <div className="grid grid-cols-7 border-b border-grey2 bg-grey3">
              {WEEKDAYS.map((d) => (
                <div key={d} className="px-2 py-2 text-center text-xs font-semibold uppercase tracking-wide text-grey1">
                  {d}
                </div>
              ))}
            </div>
            {weeks.map((week) => (
              <div key={week[0]} className="grid grid-cols-7 border-b border-grey2 last:border-b-0">
                {week.map((d) => {
                  const list = byDate.get(d) ?? [];
                  const inMonth = d.startsWith(monthPrefix);
                  const isToday = d === today;
                  return (
                    <Link
                      key={d}
                      href={`/dashboard?date=${d}`}
                      className={`group min-h-28 border-r border-grey2 p-2 text-left transition last:border-r-0 hover:bg-violet-soft/50 ${
                        inMonth ? "bg-white" : "bg-grey3/60 text-grey1"
                      }`}
                      aria-label={`${d}: ${list.length} visits`}
                    >
                      <div className="mb-1 flex items-center justify-between">
                        <span
                          className={`flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold ${
                            isToday ? "bg-violet text-white" : ""
                          }`}
                        >
                          {Number(d.slice(8))}
                        </span>
                        {list.length > 0 && <span className="text-xs font-semibold text-violet">{list.length}</span>}
                      </div>
                      <ul className="space-y-0.5">
                        {list.slice(0, 3).map((i) => (
                          <li key={i.id} className="flex items-center gap-1 truncate text-xs">
                            <span className={`h-2 w-2 shrink-0 rounded-full ${DOT[i.status]}`} />
                            <span className="truncate">
                              {formatTime12(i.slotStart)} {i.candidateName}
                            </span>
                          </li>
                        ))}
                        {list.length > 3 && <li className="text-xs text-grey1">+{list.length - 3} more</li>}
                      </ul>
                    </Link>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>
      <p className="mt-3 text-xs text-grey1">Click any day to open its day view.</p>
    </div>
  );
}

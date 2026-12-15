"use client";

import { useEffect, useState } from "react";
import type { AuditLog as Entry } from "@/db/schema";
import { api, ApiClientError } from "@/lib/client-api";
import { formatDateTime } from "@/lib/dates";
import { PageHeader, Spinner } from "@/components/ui";

const ACTION_LABEL: Record<string, string> = {
  "auth.login": "Signed in",
  "auth.password_changed": "Changed own password",
  "user.created": "Created user",
  "user.updated": "Updated user",
  "user.unlocked": "Unlocked user",
  "user.locked": "Account locked (failed logins)",
  "interview.created": "Scheduled interview",
  "interview.updated": "Edited interview",
  "interview.cancelled": "Cancelled interview",
  "interview.deleted": "Deleted interview",
  "visit.checked_in": "Checked in candidate",
  "visit.checked_out": "Checked out candidate",
  "document.uploaded": "Uploaded ID / photo",
  "document.deleted": "Deleted ID / photo",
};

/** Super Admin: paginated activity log. */
export function AuditLog() {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ entries: Entry[]; total: number; pageSize: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setData(null);
    api<{ entries: Entry[]; total: number; pageSize: number }>(`/api/audit?page=${page}`)
      .then(setData)
      .catch((e) => setError(e instanceof ApiClientError ? e.message : "Could not load activity."));
  }, [page]);

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div>
      <PageHeader title="Activity log" subtitle="Every sign-in, schedule change, check-in/out and upload is recorded here." />
      {error && <p className="alert-error mb-4">{error}</p>}
      <div className="card p-0">
        {!data ? (
          <div className="px-4">
            <Spinner />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="table-head">
                <tr>
                  <th className="px-4 py-3">When</th>
                  <th className="px-4 py-3">Who</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Record</th>
                  <th className="px-4 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-grey2">
                {data.entries.map((e) => (
                  <tr key={e.id}>
                    <td className="whitespace-nowrap px-4 py-2 text-xs text-grey1">{formatDateTime(e.createdAt)}</td>
                    <td className="px-4 py-2">{e.actorName ?? "System"}</td>
                    <td className="px-4 py-2 font-medium">{ACTION_LABEL[e.action] ?? e.action}</td>
                    <td className="px-4 py-2 text-xs">
                      {e.entityType} #{e.entityId}
                    </td>
                    <td className="max-w-md truncate px-4 py-2 font-mono text-xs text-grey1" title={e.details ?? ""}>
                      {e.details ?? ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex items-center justify-between border-t border-grey2 p-4 text-sm">
          <span className="text-grey1">
            Page {page} of {pages} · {data?.total ?? 0} entries
          </span>
          <div className="flex gap-2">
            <button className="btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              ← Newer
            </button>
            <button className="btn-ghost btn-sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>
              Older →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Role } from "@/db/schema";
import { api, ApiClientError } from "@/lib/client-api";
import { formatDateTime } from "@/lib/dates";
import { ROLE_LABELS } from "@/lib/permissions";

const ROLES = Object.keys(ROLE_LABELS) as Role[];
import type { PublicUser } from "@/services/users.service";
import { Field, Modal, PageHeader, RoleBadge, Spinner } from "@/components/ui";

type FormState = { username: string; fullName: string; email: string; role: Role; password: string; isActive: boolean };
const EMPTY: FormState = { username: "", fullName: "", email: "", role: "HR", password: "", isActive: true };

/** Super Admin: list, add and edit staff users. */
export function UsersAdmin({ currentUserId }: { currentUserId: number }) {
  const [users, setUsers] = useState<PublicUser[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState<PublicUser | "new" | null>(null);
  const [roleFilter, setRoleFilter] = useState<Role | "ALL">("ALL");
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    try {
      const d = await api<{ users: PublicUser[] }>("/api/users");
      setUsers(d.users);
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Could not load users.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function unlock(u: PublicUser) {
    try {
      await api(`/api/users/${u.id}/unlock`, { method: "POST" });
      setNotice(`${u.fullName} unlocked.`);
      load();
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Unlock failed.");
    }
  }

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (users ?? []).filter(
      (u) =>
        (roleFilter === "ALL" || u.role === roleFilter) &&
        (!q || [u.fullName, u.username, u.email ?? ""].some((v) => v.toLowerCase().includes(q))),
    );
  }, [users, roleFilter, search]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { ALL: users?.length ?? 0 };
    for (const u of users ?? []) c[u.role] = (c[u.role] ?? 0) + 1;
    return c;
  }, [users]);

  return (
    <div>
      <PageHeader
        title="Users"
        subtitle="Only Super Admins can see and manage portal users."
        actions={
          <button className="btn-primary" onClick={() => setEditing("new")}>
            + Add user
          </button>
        }
      />
      {notice && <p className="alert-success mb-4">{notice}</p>}
      {error && <p className="alert-error mb-4">{error}</p>}

      <div className="card p-0">
        <div className="flex flex-wrap items-center gap-2 border-b border-grey2 p-4">
          {(["ALL", ...ROLES] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${roleFilter === r ? "bg-violet text-white" : "bg-grey3 text-grey1 hover:bg-grey2"}`}
            >
              {r === "ALL" ? "All" : ROLE_LABELS[r]} ({counts[r] ?? 0})
            </button>
          ))}
          <input className="input ml-auto max-w-xs" placeholder="Search name, username, email" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {users === null ? (
          <div className="px-4">
            <Spinner />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead className="table-head">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Username</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Last login</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-grey2">
                {visible.map((u) => (
                  <tr key={u.id} className={u.isActive ? "" : "opacity-60"}>
                    <td className="px-4 py-3 font-medium">
                      {u.fullName} {u.id === currentUserId && <span className="text-xs text-violet">(you)</span>}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{u.username}</td>
                    <td className="px-4 py-3">{u.email || "—"}</td>
                    <td className="px-4 py-3">
                      <RoleBadge role={u.role} />
                    </td>
                    <td className="px-4 py-3">
                      {u.isLocked ? (
                        <span className="text-xs font-semibold text-amber-700">Locked</span>
                      ) : u.isActive ? (
                        <span className="text-xs font-semibold text-green-700">Active</span>
                      ) : (
                        <span className="text-xs font-semibold text-torch">Deactivated</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-grey1">{formatDateTime(u.lastLoginAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        {u.isLocked && (
                          <button className="btn-secondary btn-sm" onClick={() => unlock(u)}>
                            Unlock
                          </button>
                        )}
                        <button className="btn-ghost btn-sm" onClick={() => setEditing(u)}>
                          Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && (
        <UserFormModal
          user={editing === "new" ? null : editing}
          isSelf={editing !== "new" && editing.id === currentUserId}
          onClose={() => setEditing(null)}
          onSaved={(msg) => {
            setEditing(null);
            setNotice(msg);
            setError(null);
            load();
          }}
        />
      )}
    </div>
  );
}

function UserFormModal({
  user,
  isSelf,
  onClose,
  onSaved,
}: {
  user: PublicUser | null;
  isSelf: boolean;
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const [v, setV] = useState<FormState>(
    user ? { username: user.username, fullName: user.fullName, email: user.email ?? "", role: user.role, password: "", isActive: user.isActive } : EMPTY,
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setFormError(null);
    try {
      if (user) {
        const body: Record<string, unknown> = { fullName: v.fullName, email: v.email, role: v.role, isActive: v.isActive };
        if (v.password) body.password = v.password;
        await api(`/api/users/${user.id}`, { method: "PATCH", json: body });
        onSaved(`${v.fullName} updated${v.password ? " (password reset - share it securely)" : ""}.`);
      } else {
        await api("/api/users", { method: "POST", json: v });
        onSaved(`${v.fullName} added as ${ROLE_LABELS[v.role]}. Share the username and password with them securely.`);
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrors(err.fields);
        setFormError(err.message);
      } else setFormError("Could not save.");
      setBusy(false);
    }
  }

  const cls = (k: string) => `input ${errors[k] ? "input-error" : ""}`;

  return (
    <Modal title={user ? `Edit ${user.fullName}` : "Add user"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {formError && <p className="alert-error">{formError}</p>}
        <Field label="Full name *" error={errors.fullName}>
          <input className={cls("fullName")} value={v.fullName} onChange={(e) => setV({ ...v, fullName: e.target.value })} autoFocus />
        </Field>
        <Field label="Username *" error={errors.username} hint={user ? "Username cannot be changed" : "e.g. firstname.lastname"}>
          <input className={cls("username")} value={v.username} disabled={!!user} onChange={(e) => setV({ ...v, username: e.target.value })} autoComplete="off" />
        </Field>
        <Field label="Email" error={errors.email}>
          <input className={cls("email")} type="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} />
        </Field>
        <Field label="Role *" error={errors.role} hint={isSelf ? "You cannot change your own role" : undefined}>
          <select className={cls("role")} value={v.role} disabled={isSelf} onChange={(e) => setV({ ...v, role: e.target.value as Role })}>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label={user ? "Reset password (leave blank to keep)" : "Password *"}
          error={errors.password}
          hint="Min 8 characters with at least one letter and one number"
        >
          <input className={cls("password")} type="text" autoComplete="new-password" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} />
        </Field>
        {user && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={v.isActive} disabled={isSelf} onChange={(e) => setV({ ...v, isActive: e.target.checked })} className="h-4 w-4 accent-violet" />
            Active (unticking signs the user out and blocks login)
          </label>
        )}
        <div className="flex justify-end gap-2 border-t border-grey2 pt-4">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary" disabled={busy}>
            {busy ? "Saving..." : user ? "Save" : "Add user"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

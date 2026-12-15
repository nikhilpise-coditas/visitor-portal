"use client";

import { useState } from "react";
import { api, ApiClientError } from "@/lib/client-api";
import { Field } from "@/components/ui";

export function ChangePasswordForm() {
  const [v, setV] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (v.newPassword !== v.confirm) {
      setErrors({ confirm: "Passwords do not match" });
      return;
    }
    setBusy(true);
    setErrors({});
    try {
      await api("/api/auth/password", { method: "POST", json: { currentPassword: v.currentPassword, newPassword: v.newPassword } });
      setV({ currentPassword: "", newPassword: "", confirm: "" });
      setMsg({ ok: true, text: "Password changed. You have been signed out on other devices." });
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrors(err.fields);
        setMsg({ ok: false, text: err.message });
      }
    } finally {
      setBusy(false);
    }
  }

  const cls = (k: string) => `input ${errors[k] ? "input-error" : ""}`;
  return (
    <form onSubmit={submit} className="card max-w-md space-y-4" noValidate>
      <h2 className="text-lg font-semibold">Change password</h2>
      {msg && <p className={msg.ok ? "alert-success" : "alert-error"}>{msg.text}</p>}
      <Field label="Current password" error={errors.currentPassword}>
        <input className={cls("currentPassword")} type="password" autoComplete="current-password" value={v.currentPassword} onChange={(e) => setV({ ...v, currentPassword: e.target.value })} />
      </Field>
      <Field label="New password" error={errors.newPassword} hint="Min 8 characters with at least one letter and one number">
        <input className={cls("newPassword")} type="password" autoComplete="new-password" value={v.newPassword} onChange={(e) => setV({ ...v, newPassword: e.target.value })} />
      </Field>
      <Field label="Confirm new password" error={errors.confirm}>
        <input className={cls("confirm")} type="password" autoComplete="new-password" value={v.confirm} onChange={(e) => setV({ ...v, confirm: e.target.value })} />
      </Field>
      <button className="btn-primary" disabled={busy || !v.currentPassword || !v.newPassword}>
        {busy ? "Saving..." : "Change password"}
      </button>
    </form>
  );
}

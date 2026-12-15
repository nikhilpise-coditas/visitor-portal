/** Small shared UI building blocks. */
"use client";

import { useEffect } from "react";
import type { InterviewStatus, Role } from "@/db/schema";
import { ROLE_LABELS } from "@/lib/permissions";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-grey1">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

const STATUS_STYLE: Record<InterviewStatus, { label: string; cls: string }> = {
  SCHEDULED: { label: "Expected", cls: "bg-turquoise-soft text-cyan-800" },
  CHECKED_IN: { label: "Checked in", cls: "bg-green-100 text-green-800" },
  CHECKED_OUT: { label: "Checked out", cls: "bg-grey2 text-grey1" },
  CANCELLED: { label: "Cancelled", cls: "bg-torch-soft text-torch" },
};

export function StatusBadge({ status }: { status: InterviewStatus }) {
  const s = STATUS_STYLE[status];
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.cls}`}>{s.label}</span>;
}

export const statusLabel = (s: InterviewStatus) => STATUS_STYLE[s].label;

const ROLE_STYLE: Record<Role, string> = {
  SUPER_ADMIN: "bg-violet-soft text-violet",
  HR: "bg-turquoise-soft text-cyan-800",
  SECURITY: "bg-amber-100 text-amber-800",
};

export function RoleBadge({ role }: { role: Role }) {
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${ROLE_STYLE[role]}`}>{ROLE_LABELS[role]}</span>;
}

export function Field({
  label,
  error,
  children,
  hint,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-grey1">{hint}</span>}
      {error && <span className="field-error block">{error}</span>}
    </label>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="w-full max-w-lg rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-grey2 px-5 py-4">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} className="btn-ghost btn-sm" aria-label="Close">
            ✕
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function Spinner({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 py-8 text-sm text-grey1" role="status">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-violet border-t-transparent" />
      {label}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-grey2 bg-white px-6 py-12 text-center">
      <p className="font-heading text-lg font-semibold">{title}</p>
      {children && <div className="mt-2 text-sm text-grey1">{children}</div>}
    </div>
  );
}

export function StatCard({ label, value, accent }: { label: string; value: number | string; accent: string }) {
  return (
    <div className="card relative overflow-hidden p-4">
      <span className={`absolute inset-y-0 left-0 w-1 ${accent}`} />
      <p className="font-heading text-3xl font-extrabold">{value}</p>
      <p className="mt-1 text-sm text-grey1">{label}</p>
    </div>
  );
}

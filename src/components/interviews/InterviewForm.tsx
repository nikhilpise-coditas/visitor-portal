"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, ApiClientError } from "@/lib/client-api";
import { todayLocal } from "@/lib/dates";
import type { InterviewView } from "@/services/interviews.service";
import { Field } from "@/components/ui";

type Values = {
  candidateName: string;
  candidatePhone: string;
  candidateEmail: string;
  position: string;
  pocName: string;
  interviewerName: string;
  visitDate: string;
  slotStart: string;
  slotEnd: string;
  notes: string;
};

/** Create or edit an interview visit (HR / Super Admin). */
export function InterviewForm({
  existing,
  defaultPoc,
  defaultDate,
}: {
  existing?: InterviewView;
  defaultPoc: string;
  defaultDate?: string;
}) {
  const router = useRouter();
  const [values, setValues] = useState<Values>({
    candidateName: existing?.candidateName ?? "",
    candidatePhone: existing?.candidatePhone ?? "",
    candidateEmail: existing?.candidateEmail ?? "",
    position: existing?.position ?? "",
    pocName: existing?.pocName ?? defaultPoc,
    interviewerName: existing?.interviewerName ?? "",
    visitDate: existing?.visitDate ?? defaultDate ?? todayLocal(),
    slotStart: existing?.slotStart ?? "10:00",
    slotEnd: existing?.slotEnd ?? "11:00",
    notes: existing?.notes ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (k: keyof Values) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setValues((v) => ({ ...v, [k]: e.target.value }));

  const inputCls = (k: keyof Values) => `input ${errors[k] ? "input-error" : ""}`;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setFormError(null);
    try {
      const res = await api<{ interview: InterviewView }>(existing ? `/api/interviews/${existing.id}` : "/api/interviews", {
        method: existing ? "PATCH" : "POST",
        json: values,
      });
      router.push(`/interviews/${res.interview.id}?saved=1`);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrors(err.fields);
        setFormError(err.message);
      } else setFormError("Could not save. Check your connection.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-6" noValidate>
      {formError && <p className="alert-error">{formError}</p>}

      <section>
        <h2 className="mb-3 text-lg font-semibold">Candidate</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Candidate name *" error={errors.candidateName}>
            <input className={inputCls("candidateName")} value={values.candidateName} onChange={set("candidateName")} required maxLength={120} />
          </Field>
          <Field label="Position / role applied for" error={errors.position}>
            <input className={inputCls("position")} value={values.position} onChange={set("position")} maxLength={120} />
          </Field>
          <Field label="Phone" error={errors.candidatePhone}>
            <input className={inputCls("candidatePhone")} type="tel" value={values.candidatePhone} onChange={set("candidatePhone")} maxLength={30} />
          </Field>
          <Field label="Email" error={errors.candidateEmail}>
            <input className={inputCls("candidateEmail")} type="email" value={values.candidateEmail} onChange={set("candidateEmail")} maxLength={160} />
          </Field>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Visit</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Date of visit *" error={errors.visitDate}>
            <input className={inputCls("visitDate")} type="date" value={values.visitDate} onChange={set("visitDate")} required />
          </Field>
          <Field label="Slot start *" error={errors.slotStart}>
            <input className={inputCls("slotStart")} type="time" value={values.slotStart} onChange={set("slotStart")} required />
          </Field>
          <Field label="Slot end *" error={errors.slotEnd}>
            <input className={inputCls("slotEnd")} type="time" value={values.slotEnd} onChange={set("slotEnd")} required />
          </Field>
          <Field label="HR point of contact (POC) *" error={errors.pocName}>
            <input className={inputCls("pocName")} value={values.pocName} onChange={set("pocName")} required maxLength={120} />
          </Field>
          <Field label="Interviewer name *" error={errors.interviewerName}>
            <input className={inputCls("interviewerName")} value={values.interviewerName} onChange={set("interviewerName")} required maxLength={120} />
          </Field>
        </div>
        <div className="mt-4">
          <Field label="Notes for security / interviewer" error={errors.notes} hint="e.g. floor, meeting room, documents to bring">
            <textarea className={inputCls("notes")} rows={3} value={values.notes} onChange={set("notes")} maxLength={1000} />
          </Field>
        </div>
      </section>

      <div className="flex flex-wrap justify-end gap-2 border-t border-grey2 pt-4">
        <button type="button" className="btn-ghost" onClick={() => router.back()}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? "Saving..." : existing ? "Save changes" : "Schedule interview"}
        </button>
      </div>
    </form>
  );
}

"use client";

import type {
  CohortSummaryDto,
  EnrolmentStatus,
  EnrolStudentResponse,
  MentorOptionDto,
  PaymentPlan,
  ProgrammeDto,
  StudentSource,
  StudentSummaryDto,
} from "@incepto/contracts";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

const STATUS_BADGE: Record<EnrolmentStatus, string> = {
  active: "bg-[var(--teal-soft)] text-[var(--brand-teal)]",
  deferred: "bg-amber-100 text-amber-900",
  reactivated: "bg-sky-100 text-sky-900",
  completed: "bg-emerald-100 text-emerald-900",
  withdrawn: "bg-rose-100 text-rose-900",
  suspended: "bg-orange-100 text-orange-900",
  archived: "bg-slate-200 text-slate-700",
};

export function StudentsView({
  initialStudents,
  programmes,
  cohorts,
  mentors,
}: {
  initialStudents: StudentSummaryDto[];
  programmes: ProgrammeDto[];
  cohorts: CohortSummaryDto[];
  mentors: MentorOptionDto[];
}) {
  const router = useRouter();
  const [students, setStudents] =
    useState<StudentSummaryDto[]>(initialStudents);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // 4-step Enrolment Wizard state
  const [wizardOpen, setWizardOpen] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [source, setSource] = useState<StudentSource>("direct");
  const [notes, setNotes] = useState("");
  const [programmeId, setProgrammeId] = useState(programmes[0]?.id ?? "");
  const [cohortId, setCohortId] = useState("");
  const [mentorId, setMentorId] = useState("");
  const [paymentPlan, setPaymentPlan] = useState<PaymentPlan>("full");
  const [submitting, setSubmitting] = useState(false);

  async function refreshStudents() {
    const res = await fetch("/api/app/students", { credentials: "include" });
    if (!res.ok) return;
    const payload = (await res.json()) as { students: StudentSummaryDto[] };
    setStudents(payload.students);
  }

  async function handleEnrol(event: React.FormEvent) {
    event.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/app/students", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          phone: phone.trim() || null,
          source,
          notes: notes.trim() || null,
          programmeId,
          cohortId: cohortId || null,
          mentorId: mentorId || null,
          paymentPlan,
        }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as {
          message?: string;
        };
        setErrorMessage(err.message ?? "Unable to enrol student.");
        return;
      }
      const data = (await res.json()) as EnrolStudentResponse;
      await refreshStudents();
      setWizardOpen(false);
      setStatusMessage(
        `Enrolled ${data.studentCode}.${data.mentorLoadWarning ? ` Warning: assigned mentor now has ${data.mentorActiveCount} active students (≥8).` : ""}`,
      );
      router.push(`/admin/students/${data.studentId}`);
    } finally {
      setSubmitting(false);
    }
  }

  const filtered = students.filter((s) => {
    if (statusFilter !== "all" && s.enrolmentStatus !== statusFilter) {
      return false;
    }
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.fullName.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      s.studentCode.toLowerCase().includes(q)
    );
  });

  const selectedProgramme = programmes.find((p) => p.id === programmeId);
  const selectedCohort = cohorts.find((c) => c.id === cohortId);
  const selectedMentor = mentors.find((m) => m.id === mentorId);

  return (
    <div className="space-y-5">
      <section className="surface-card flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, or ISC code..."
            className="w-64 rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-sm"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-sm"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="deferred">Deferred</option>
            <option value="reactivated">Reactivated</option>
            <option value="completed">Completed</option>
            <option value="withdrawn">Withdrawn</option>
            <option value="suspended">Suspended</option>
            <option value="archived">Archived</option>
          </select>
        </div>
        <button
          type="button"
          onClick={() => {
            setStep(1);
            setWizardOpen(true);
          }}
          className="btn-primary"
        >
          + Enrol New Student (§30A)
        </button>
      </section>

      {errorMessage ? (
        <div className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900">
          {errorMessage}
        </div>
      ) : null}
      {statusMessage ? (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          {statusMessage}
        </div>
      ) : null}

      <section className="surface-card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] text-xs uppercase text-[var(--ink-secondary)]">
              <th className="py-2 pr-4">Code</th>
              <th className="py-2 pr-4">Scholar</th>
              <th className="py-2 pr-4">Programme / Cohort</th>
              <th className="py-2 pr-4">Mentor</th>
              <th className="py-2 pr-4">Current Phase / Block</th>
              <th className="py-2 pr-4">Status</th>
              <th className="py-2">Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="py-6 text-center text-sm text-[var(--ink-secondary)]"
                >
                  No students match the current filter.
                </td>
              </tr>
            ) : (
              filtered.map((s) => (
                <tr
                  key={s.id}
                  className="border-b border-[var(--border-subtle)]/60"
                >
                  <td className="py-2.5 pr-4 font-mono text-xs font-bold text-[var(--brand-navy)]">
                    {s.studentCode}
                  </td>
                  <td className="py-2.5 pr-4">
                    <div className="font-semibold text-[var(--brand-navy)]">
                      {s.fullName}
                    </div>
                    <div className="text-xs text-[var(--ink-secondary)]">
                      {s.email}
                    </div>
                  </td>
                  <td className="py-2.5 pr-4">
                    <div>{s.programmeName ?? "—"}</div>
                    <div className="text-xs text-[var(--ink-secondary)]">
                      {s.cohortName ?? "No cohort"}
                    </div>
                  </td>
                  <td className="py-2.5 pr-4">
                    {s.mentorName ?? "Unassigned"}
                  </td>
                  <td className="py-2.5 pr-4">
                    {s.currentBlockCode ? (
                      <span>
                        <span className="font-bold">{s.currentBlockCode}</span>{" "}
                        · {s.progressPct}%
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="py-2.5 pr-4">
                    {s.enrolmentStatus ? (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${STATUS_BADGE[s.enrolmentStatus]}`}
                      >
                        {s.enrolmentStatus}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="py-2.5">
                    <Link
                      href={`/admin/students/${s.id}`}
                      className="text-xs font-bold text-[var(--brand-teal)] underline"
                    >
                      View Detail →
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>

      {wizardOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={(e) => void handleEnrol(e)}
            className="surface-card w-full max-w-xl space-y-4 bg-white"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[var(--brand-navy)]">
                4-Step Student Enrolment Wizard (§30A) — Step {step} of 4
              </h2>
              <button
                type="button"
                onClick={() => setWizardOpen(false)}
                className="rounded border px-2.5 py-1 text-xs font-semibold"
              >
                Close
              </button>
            </div>

            {step === 1 ? (
              <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-xs font-semibold">
                    Full Name *
                    <input
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="mt-1 w-full rounded border px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="text-xs font-semibold">
                    Email *
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="mt-1 w-full rounded border px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="text-xs font-semibold">
                    Phone
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="mt-1 w-full rounded border px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="text-xs font-semibold">
                    Source
                    <select
                      value={source}
                      onChange={(e) =>
                        setSource(e.target.value as StudentSource)
                      }
                      className="mt-1 w-full rounded border px-3 py-2 text-sm"
                    >
                      <option value="direct">Direct</option>
                      <option value="application">Application</option>
                      <option value="referral">Referral</option>
                      <option value="import">Import</option>
                    </select>
                  </label>
                </div>
                <label className="block text-xs font-semibold">
                  Notes
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="mt-1 w-full rounded border px-3 py-2 text-sm"
                  />
                </label>
              </div>
            ) : null}

            {step === 2 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold">
                  Programme *
                  <select
                    value={programmeId}
                    onChange={(e) => setProgrammeId(e.target.value)}
                    className="mt-1 w-full rounded border px-3 py-2 text-sm"
                  >
                    {programmes.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.programmeType.toUpperCase()})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-xs font-semibold">
                  Cohort
                  <select
                    value={cohortId}
                    onChange={(e) => setCohortId(e.target.value)}
                    className="mt-1 w-full rounded border px-3 py-2 text-sm"
                  >
                    <option value="">Unassigned</option>
                    {cohorts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.studentCount}
                        {c.capacity ? `/${c.capacity}` : ""})
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            ) : null}

            {step === 3 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold">
                  Mentor
                  <select
                    value={mentorId}
                    onChange={(e) => setMentorId(e.target.value)}
                    className="mt-1 w-full rounded border px-3 py-2 text-sm"
                  >
                    <option value="">Unassigned</option>
                    {mentors.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.email})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-xs font-semibold">
                  Payment Plan *
                  <select
                    value={paymentPlan}
                    onChange={(e) =>
                      setPaymentPlan(e.target.value as PaymentPlan)
                    }
                    className="mt-1 w-full rounded border px-3 py-2 text-sm"
                  >
                    <option value="full">Full Payment</option>
                    <option value="50-50">50-50 Split</option>
                    <option value="3-instalment">3-Instalment Plan</option>
                  </select>
                </label>
              </div>
            ) : null}

            {step === 4 ? (
              <div className="space-y-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4 text-sm">
                <p>
                  <strong>Scholar:</strong> {fullName} ({email})
                </p>
                <p>
                  <strong>Programme:</strong>{" "}
                  {selectedProgramme?.name ?? "None selected"}
                </p>
                <p>
                  <strong>Cohort:</strong>{" "}
                  {selectedCohort?.name ?? "Unassigned"}
                </p>
                <p>
                  <strong>Mentor:</strong>{" "}
                  {selectedMentor?.name ?? "Unassigned"}
                </p>
                <p>
                  <strong>Payment Plan:</strong> {paymentPlan}
                </p>
                <p className="text-xs text-[var(--ink-secondary)]">
                  Enrolling will atomically create the student user account,
                  enrolment, initial phase/block assignment, payment schedule,
                  and welcome notification.
                </p>
              </div>
            ) : null}

            <div className="flex justify-between pt-2">
              <button
                type="button"
                disabled={step === 1}
                onClick={() =>
                  setStep((s) => Math.max(1, s - 1) as 1 | 2 | 3 | 4)
                }
                className="rounded-lg border px-4 py-2 text-sm font-semibold disabled:opacity-40"
              >
                Back
              </button>
              {step < 4 ? (
                <button
                  type="button"
                  onClick={() =>
                    setStep((s) => Math.min(4, s + 1) as 1 | 2 | 3 | 4)
                  }
                  className="btn-primary"
                >
                  Next Step →
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary"
                >
                  {submitting ? "Enrolling..." : "Confirm & Enrol Student"}
                </button>
              )}
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}

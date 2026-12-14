"use client";

import type {
  CohortSummaryDto,
  EnrolmentStatus,
  MentorOptionDto,
  PhaseActionType,
  PhaseManagementResponse,
  ProgrammeDto,
  StudentDetailResponse,
} from "@incepto/contracts";
import Link from "next/link";
import { useState } from "react";

type TabKey =
  "overview" | "dims" | "payments" | "sessions" | "documents" | "events";

export function StudentDetailView({
  initialDetail,
  programmes,
  cohorts,
  mentors,
  isAdmin,
}: {
  initialDetail: StudentDetailResponse;
  programmes: ProgrammeDto[];
  cohorts: CohortSummaryDto[];
  mentors: MentorOptionDto[];
  isAdmin: boolean;
}) {
  const [detail, setDetail] = useState<StudentDetailResponse>(initialDetail);
  const [tab, setTab] = useState<TabKey>("overview");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const activeEnrolment = detail.enrolments[0] ?? null;

  // Profile form state (§30B)
  const [fullName, setFullName] = useState(detail.student.fullName);
  const [phone, setPhone] = useState(detail.student.phone ?? "");
  const [notes, setNotes] = useState(detail.student.notes ?? "");

  // Reassignment state (§30B)
  const [cohortId, setCohortId] = useState(activeEnrolment?.cohortId ?? "");
  const [mentorId, setMentorId] = useState(activeEnrolment?.mentorId ?? "");
  const [programmeId, setProgrammeId] = useState(
    activeEnrolment?.programmeId ?? "",
  );

  // Lifecycle transition state (§11C)
  const [nextStatus, setNextStatus] = useState<EnrolmentStatus>(
    activeEnrolment?.status ?? "active",
  );
  const [lifecycleReason, setLifecycleReason] = useState("");

  // DIMS 5-dimension scores (§11C)
  const [designScore, setDesignScore] = useState(
    activeEnrolment?.dims?.designScore ?? 3,
  );
  const [inquiryScore, setInquiryScore] = useState(
    activeEnrolment?.dims?.inquiryScore ?? 3,
  );
  const [methodologyScore, setMethodologyScore] = useState(
    activeEnrolment?.dims?.methodologyScore ?? 3,
  );
  const [scholarlyWritingScore, setScholarlyWritingScore] = useState(
    activeEnrolment?.dims?.scholarlyWritingScore ?? 3,
  );
  const [synthesisScore, setSynthesisScore] = useState(
    activeEnrolment?.dims?.synthesisScore ?? 3,
  );
  const [dimsNotes, setDimsNotes] = useState(
    activeEnrolment?.dims?.notes ?? "",
  );

  async function refreshDetail() {
    const res = await fetch(`/api/app/students/${detail.student.id}`, {
      credentials: "include",
    });
    if (!res.ok) return;
    const updated = (await res.json()) as StudentDetailResponse;
    setDetail(updated);
  }

  async function handleProfileSave(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await fetch(`/api/app/students/${detail.student.id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          phone: phone.trim() || null,
          notes: notes.trim() || null,
        }),
      });
      if (!res.ok) {
        setErrorMessage("Failed to update student profile.");
        return;
      }
      await refreshDetail();
      setStatusMessage("Student profile updated.");
    } finally {
      setSaving(false);
    }
  }

  async function handleReassign(event: React.FormEvent) {
    event.preventDefault();
    if (!activeEnrolment) return;
    setSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await fetch(
        `/api/app/students/${detail.student.id}/enrolments/${activeEnrolment.id}/reassign`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            cohortId: cohortId || null,
            mentorId: mentorId || null,
            programmeId: programmeId || undefined,
          }),
        },
      );
      if (!res.ok) {
        setErrorMessage("Failed to reassign enrolment.");
        return;
      }
      await refreshDetail();
      setStatusMessage("Enrolment cohort/mentor/programme updated.");
    } finally {
      setSaving(false);
    }
  }

  async function handleLifecycle(event: React.FormEvent) {
    event.preventDefault();
    if (!activeEnrolment) return;
    setSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await fetch(
        `/api/app/students/${detail.student.id}/enrolments/${activeEnrolment.id}/transition`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: nextStatus,
            reason: lifecycleReason.trim() || null,
          }),
        },
      );
      if (!res.ok) {
        setErrorMessage("Failed to update lifecycle status.");
        return;
      }
      await refreshDetail();
      setLifecycleReason("");
      setStatusMessage(`Enrolment status updated to '${nextStatus}'.`);
    } finally {
      setSaving(false);
    }
  }

  async function handleDimsSave(event: React.FormEvent) {
    event.preventDefault();
    if (!activeEnrolment) return;
    setSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await fetch(
        `/api/app/students/${detail.student.id}/enrolments/${activeEnrolment.id}/dims`,
        {
          method: "PUT",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            designScore: Number(designScore),
            inquiryScore: Number(inquiryScore),
            methodologyScore: Number(methodologyScore),
            scholarlyWritingScore: Number(scholarlyWritingScore),
            synthesisScore: Number(synthesisScore),
            notes: dimsNotes.trim() || null,
          }),
        },
      );
      if (!res.ok) {
        setErrorMessage("Failed to save DIMS scores.");
        return;
      }
      await refreshDetail();
      setStatusMessage("DIMS 5-dimension assessment saved.");
    } finally {
      setSaving(false);
    }
  }

  // Phase Resume / Revisit state (§20B)
  const [phaseAction, setPhaseAction] = useState<PhaseActionType>("revisit");
  const [targetPhaseId, setTargetPhaseId] = useState<string>(
    activeEnrolment?.phaseAssignments[0]?.phaseId ?? "",
  );
  const [phaseReason, setPhaseReason] = useState<string>("");
  const [phaseAudit, setPhaseAudit] = useState<PhaseManagementResponse | null>(
    null,
  );

  async function loadPhaseAudit() {
    if (!activeEnrolment) return;
    const res = await fetch(
      `/api/app/students/${detail.student.id}/enrolments/${activeEnrolment.id}/phase-management`,
      { credentials: "include" },
    );
    if (res.ok) {
      setPhaseAudit((await res.json()) as PhaseManagementResponse);
    }
  }

  async function handlePhaseActionSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeEnrolment || !targetPhaseId || phaseReason.trim().length < 10) {
      return;
    }
    setSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await fetch(
        `/api/app/students/${detail.student.id}/enrolments/${activeEnrolment.id}/phase-action`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: phaseAction,
            targetPhaseId,
            reason: phaseReason.trim(),
          }),
        },
      );
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          message?: string;
        } | null;
        throw new Error(body?.message ?? "Failed to update phase.");
      }
      const updated = (await res.json()) as PhaseManagementResponse;
      setPhaseAudit(updated);
      setPhaseReason("");
      await refreshDetail();
      setStatusMessage(
        phaseAction === "revisit"
          ? "Phase revisit applied and logged."
          : "Phase resume applied and logged.",
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Phase action failed.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/students"
          className="text-xs font-bold text-[var(--brand-teal)] underline"
        >
          ← Back to All Students
        </Link>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["overview", "Overview & Phases"],
              ["dims", "DIMS (§11C)"],
              ["payments", "Payments"],
              ["sessions", "Sessions (2C)"],
              ["documents", "Documents (2D)"],
              ["events", "Activity Log"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold ${tab === key ? "bg-[var(--brand-navy)] text-white" : "border border-[var(--border-subtle)] bg-white text-[var(--ink-secondary)]"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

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

      {tab === "overview" ? (
        <div className="space-y-5">
          {activeEnrolment ? (
            <section className="surface-card space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-[var(--brand-navy)]">
                  {activeEnrolment.programmeType === "phd"
                    ? "PhD Phase Progression (P0–P8)"
                    : `DBA Block Progression (${activeEnrolment.dbaTier ?? "focus"})`}
                </h2>
                <span className="rounded-full bg-[var(--teal-soft)] px-3 py-1 text-xs font-bold text-[var(--brand-teal)]">
                  Status: {activeEnrolment.status}
                </span>
              </div>
              <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-4">
                {activeEnrolment.phaseAssignments.map((pa) => (
                  <div
                    key={pa.id}
                    className={`rounded-lg border p-3 text-xs ${pa.status === "completed" ? "border-emerald-300 bg-emerald-50" : pa.status === "in_progress" ? "border-[var(--brand-teal)] bg-[var(--teal-soft)]/40" : pa.status === "paused" ? "border-amber-300 bg-amber-50" : "border-[var(--border-subtle)] bg-slate-50 opacity-75"}`}
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span>{pa.blockCode}</span>
                      <span className="uppercase">{pa.status}</span>
                    </div>
                    <p className="mt-1 text-[var(--brand-navy)]">{pa.label}</p>
                  </div>
                ))}
              </div>

              {isAdmin ? (
                <div className="mt-4 rounded-lg border border-[var(--border-subtle)] bg-slate-50 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[var(--brand-navy)]">
                      Admin Phase Controls (§20B Resume / Revisit)
                    </h3>
                    <button
                      type="button"
                      onClick={() => void loadPhaseAudit()}
                      className="text-xs font-semibold text-[var(--brand-teal)] underline"
                    >
                      Load Phase Audit History
                    </button>
                  </div>
                  <form
                    onSubmit={(e) => void handlePhaseActionSubmit(e)}
                    className="grid gap-3 md:grid-cols-3"
                  >
                    <label className="block text-xs font-semibold">
                      Action
                      <select
                        value={phaseAction}
                        onChange={(e) =>
                          setPhaseAction(e.target.value as PhaseActionType)
                        }
                        className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
                      >
                        <option value="revisit">↩ Revisit (Go Back)</option>
                        <option value="resume">▶ Resume (Move Forward)</option>
                      </select>
                    </label>
                    <label className="block text-xs font-semibold">
                      Target Phase / Block
                      <select
                        value={targetPhaseId}
                        onChange={(e) => setTargetPhaseId(e.target.value)}
                        className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
                      >
                        {activeEnrolment.phaseAssignments.map((pa) => (
                          <option key={pa.phaseId} value={pa.phaseId}>
                            {pa.blockCode} — {pa.label} ({pa.status})
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="md:col-span-3">
                      <label className="block text-xs font-semibold">
                        Mandatory Reason (min 10 characters) *
                        <textarea
                          rows={2}
                          value={phaseReason}
                          onChange={(e) => setPhaseReason(e.target.value)}
                          placeholder="Explain why this phase is being revisited or resumed…"
                          className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
                        />
                      </label>
                    </div>
                    <div>
                      <button
                        type="submit"
                        disabled={
                          saving ||
                          !targetPhaseId ||
                          phaseReason.trim().length < 10
                        }
                        className="rounded-lg bg-[var(--brand-navy)] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                      >
                        Confirm{" "}
                        {phaseAction === "revisit" ? "Revisit" : "Resume"}
                      </button>
                    </div>
                  </form>
                  {phaseAudit && phaseAudit.auditLog.length > 0 ? (
                    <ul className="space-y-1 text-xs">
                      {phaseAudit.auditLog.map((entry) => (
                        <li
                          key={entry.id}
                          className="rounded border bg-white px-3 py-2"
                        >
                          <span className="font-bold uppercase">
                            {entry.action}
                          </span>{" "}
                          ({entry.fromStatus ?? "—"} → {entry.toStatus ?? "—"})
                          · {entry.reason ?? "—"} ·{" "}
                          <span className="text-[var(--ink-secondary)]">
                            {entry.actorName ?? "Admin"} ·{" "}
                            {new Date(entry.createdAt).toLocaleString()}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ) : null}
            </section>
          ) : null}

          {isAdmin ? (
            <div className="grid gap-5 lg:grid-cols-2">
              <form
                onSubmit={(e) => void handleProfileSave(e)}
                className="surface-card space-y-3"
              >
                <h3 className="text-base font-bold text-[var(--brand-navy)]">
                  Profile Details (§30B)
                </h3>
                <label className="block text-xs font-semibold">
                  Full Name
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
                  />
                </label>
                <label className="block text-xs font-semibold">
                  Phone
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
                  />
                </label>
                <label className="block text-xs font-semibold">
                  Admin Notes
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
                  />
                </label>
                <button type="submit" disabled={saving} className="btn-primary">
                  Save Profile
                </button>
              </form>

              {activeEnrolment ? (
                <div className="space-y-5">
                  <form
                    onSubmit={(e) => void handleReassign(e)}
                    className="surface-card space-y-3"
                  >
                    <h3 className="text-base font-bold text-[var(--brand-navy)]">
                      Reassign Cohort / Mentor / Programme
                    </h3>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="text-xs font-semibold">
                        Programme
                        <select
                          value={programmeId}
                          onChange={(e) => setProgrammeId(e.target.value)}
                          className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
                        >
                          {programmes.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="text-xs font-semibold">
                        Cohort
                        <select
                          value={cohortId}
                          onChange={(e) => setCohortId(e.target.value)}
                          className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
                        >
                          <option value="">Unassigned</option>
                          {cohorts.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <label className="block text-xs font-semibold">
                      Mentor
                      <select
                        value={mentorId}
                        onChange={(e) => setMentorId(e.target.value)}
                        className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
                      >
                        <option value="">Unassigned</option>
                        {mentors.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="submit"
                      disabled={saving}
                      className="btn-primary"
                    >
                      Save Reassignment
                    </button>
                  </form>

                  <form
                    onSubmit={(e) => void handleLifecycle(e)}
                    className="surface-card space-y-3"
                  >
                    <h3 className="text-base font-bold text-[var(--brand-navy)]">
                      Lifecycle Transition (§11C)
                    </h3>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="text-xs font-semibold">
                        Target Status
                        <select
                          value={nextStatus}
                          onChange={(e) =>
                            setNextStatus(e.target.value as EnrolmentStatus)
                          }
                          className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
                        >
                          <option value="active">Active</option>
                          <option value="deferred">Deferred</option>
                          <option value="reactivated">Reactivated</option>
                          <option value="completed">Completed</option>
                          <option value="withdrawn">
                            Withdrawn (90d grace)
                          </option>
                          <option value="suspended">Suspended</option>
                          <option value="archived">Archived</option>
                        </select>
                      </label>
                      <label className="text-xs font-semibold">
                        Reason
                        <input
                          value={lifecycleReason}
                          onChange={(e) => setLifecycleReason(e.target.value)}
                          className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
                        />
                      </label>
                    </div>
                    <button
                      type="submit"
                      disabled={saving}
                      className="btn-primary"
                    >
                      Apply Lifecycle Status
                    </button>
                  </form>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {tab === "dims" && activeEnrolment ? (
        <form
          onSubmit={(e) => void handleDimsSave(e)}
          className="surface-card space-y-4"
        >
          <h2 className="text-lg font-bold text-[var(--brand-navy)]">
            DIMS 5-Dimension Research Readiness (1–5)
          </h2>
          <div className="grid gap-3 sm:grid-cols-5">
            {(
              [
                ["Design", designScore, setDesignScore],
                ["Inquiry", inquiryScore, setInquiryScore],
                ["Methodology", methodologyScore, setMethodologyScore],
                [
                  "Scholarly Writing",
                  scholarlyWritingScore,
                  setScholarlyWritingScore,
                ],
                ["Synthesis", synthesisScore, setSynthesisScore],
              ] as const
            ).map(([label, val, setter]) => (
              <label key={label} className="text-xs font-semibold">
                {label}
                <input
                  type="number"
                  min={1}
                  max={5}
                  disabled={!isAdmin}
                  value={val}
                  onChange={(e) => setter(Number(e.target.value))}
                  className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
                />
              </label>
            ))}
          </div>
          <label className="block text-xs font-semibold">
            Assessment Notes
            <textarea
              rows={3}
              disabled={!isAdmin}
              value={dimsNotes}
              onChange={(e) => setDimsNotes(e.target.value)}
              className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
            />
          </label>
          {isAdmin ? (
            <button type="submit" disabled={saving} className="btn-primary">
              Save DIMS Scores
            </button>
          ) : null}
        </form>
      ) : null}

      {tab === "payments" && activeEnrolment ? (
        <section className="surface-card overflow-x-auto">
          <h2 className="mb-3 text-lg font-bold text-[var(--brand-navy)]">
            Payment Schedule ({activeEnrolment.paymentPlan})
          </h2>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b text-xs uppercase text-[var(--ink-secondary)]">
                <th className="py-2 pr-4">Instalment</th>
                <th className="py-2 pr-4">Amount Due</th>
                <th className="py-2 pr-4">Amount Paid</th>
                <th className="py-2 pr-4">Due Date</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {activeEnrolment.payments.map((p) => (
                <tr key={p.id} className="border-b/60 border-b">
                  <td className="py-2 pr-4">#{p.instalmentNo}</td>
                  <td className="py-2 pr-4">
                    {p.currency} {p.amountDue.toLocaleString()}
                  </td>
                  <td className="py-2 pr-4">
                    {p.currency} {p.amountPaid.toLocaleString()}
                  </td>
                  <td className="py-2 pr-4">{p.dueDate}</td>
                  <td className="py-2 font-semibold">{p.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {tab === "sessions" ? (
        <section className="surface-card">
          <h2 className="text-base font-bold text-[var(--brand-navy)]">
            Sessions & Google Meet
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Session scheduling and dual mentor notes will be available in Phase
            2C.
          </p>
        </section>
      ) : null}

      {tab === "documents" ? (
        <section className="surface-card space-y-3">
          <h2 className="text-base font-bold text-[var(--brand-navy)]">
            Documents, Achievements & Scholar Vault (§11A / §20C)
          </h2>
          <p className="text-sm text-[var(--ink-secondary)]">
            Manage this scholar&apos;s uploaded materials, milestone badges, and
            curated Scholar Vault outputs.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/documents"
              className="rounded-lg bg-[var(--brand-navy)] px-3 py-1.5 text-xs font-bold text-white"
            >
              Open Document Pipeline
            </Link>
            <Link
              href="/admin/scholar-vault"
              className="rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--brand-navy)]"
            >
              Open Scholar Vault
            </Link>
            <Link
              href="/admin/achievements"
              className="rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--brand-navy)]"
            >
              View Achievements
            </Link>
          </div>
        </section>
      ) : null}

      {tab === "events" && activeEnrolment ? (
        <section className="surface-card space-y-2">
          <h2 className="text-base font-bold text-[var(--brand-navy)]">
            Enrolment Activity Log
          </h2>
          <ul className="space-y-1.5 text-xs">
            {activeEnrolment.events.map((ev) => (
              <li
                key={ev.id}
                className="rounded border border-[var(--border-subtle)] px-3 py-2"
              >
                <span className="font-bold">{ev.eventType}</span> ·{" "}
                {new Date(ev.createdAt).toLocaleString()}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

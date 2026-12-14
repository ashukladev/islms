"use client";

import type {
  ApplicationDetailResponse,
  ApplicationDto,
  ApplicationStatus,
  CohortSummaryDto,
  MentorOptionDto,
  PaymentPlan,
  ProgrammeDto,
  StudentSource,
} from "@incepto/contracts";

const ALLOWED_APPLICATION_TRANSITIONS: Record<
  ApplicationStatus,
  readonly ApplicationStatus[]
> = {
  received: ["under_review", "rejected"],
  under_review: ["shortlisted", "rejected"],
  shortlisted: ["interview_scheduled", "rejected"],
  interview_scheduled: ["offer_sent", "rejected"],
  offer_sent: ["enrolled", "rejected"],
  enrolled: [],
  rejected: [],
};

import Link from "next/link";
import { useState } from "react";

const STAGES: Array<{ key: ApplicationStatus; label: string; badge: string }> =
  [
    {
      key: "received",
      label: "Received",
      badge: "bg-slate-100 text-slate-800",
    },
    {
      key: "under_review",
      label: "Under Review",
      badge: "bg-sky-100 text-sky-900",
    },
    {
      key: "shortlisted",
      label: "Shortlisted",
      badge: "bg-indigo-100 text-indigo-900",
    },
    {
      key: "interview_scheduled",
      label: "Interview",
      badge: "bg-[var(--gold-soft)] text-[var(--brand-navy)]",
    },
    {
      key: "offer_sent",
      label: "Offer Sent",
      badge: "bg-amber-100 text-amber-900",
    },
    {
      key: "enrolled",
      label: "Enrolled",
      badge: "bg-[var(--teal-soft)] text-[var(--brand-teal)]",
    },
    { key: "rejected", label: "Rejected", badge: "bg-rose-100 text-rose-900" },
  ];

export function ApplicationsView({
  initialApplications,
  programmes,
  cohorts,
  mentors,
}: {
  initialApplications: ApplicationDto[];
  programmes: ProgrammeDto[];
  cohorts: CohortSummaryDto[];
  mentors: MentorOptionDto[];
}) {
  const [applications, setApplications] =
    useState<ApplicationDto[]>(initialApplications);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"kanban" | "table">("kanban");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Create Application Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [programmeId, setProgrammeId] = useState(programmes[0]?.id ?? "");
  const [source, setSource] = useState<StudentSource>("application");
  const [researchTopic, setResearchTopic] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Detail & Transition Modal
  const [detail, setDetail] = useState<ApplicationDetailResponse | null>(null);
  const [toStatus, setToStatus] = useState<ApplicationStatus>("under_review");
  const [reason, setReason] = useState("");
  const [interviewAt, setInterviewAt] = useState("");
  const [interviewMeetUrl, setInterviewMeetUrl] = useState("");
  const [cohortId, setCohortId] = useState("");
  const [mentorId, setMentorId] = useState("");
  const [paymentPlan, setPaymentPlan] = useState<PaymentPlan>("full");

  async function refreshApplications() {
    const res = await fetch("/api/app/applications", {
      credentials: "include",
    });
    if (!res.ok) return;
    const payload = (await res.json()) as { applications: ApplicationDto[] };
    setApplications(payload.applications);
  }

  async function openDetail(id: string) {
    setErrorMessage(null);
    const res = await fetch(`/api/app/applications/${id}`, {
      credentials: "include",
    });
    if (!res.ok) {
      setErrorMessage("Failed to load application details.");
      return;
    }
    const data = (await res.json()) as ApplicationDetailResponse;
    setDetail(data);
    const allowed = ALLOWED_APPLICATION_TRANSITIONS[data.application.status];
    setToStatus(allowed[0] ?? data.application.status);
    setReason("");
    setInterviewAt("");
    setInterviewMeetUrl("");
    setCohortId("");
    setMentorId("");
    setPaymentPlan("full");
  }

  async function handleCreate(event: React.FormEvent) {
    event.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/app/applications", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          phone: phone.trim() || null,
          programmeId,
          source,
          researchTopic: researchTopic.trim() || null,
          notes: notes.trim() || null,
        }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as {
          message?: string;
        };
        setErrorMessage(err.message ?? "Unable to create application.");
        return;
      }
      await refreshApplications();
      setCreateOpen(false);
      setFullName("");
      setEmail("");
      setPhone("");
      setResearchTopic("");
      setNotes("");
      setStatusMessage("Application created in 'received' stage.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleTransition(event: React.FormEvent) {
    event.preventDefault();
    if (!detail) return;
    setErrorMessage(null);
    setStatusMessage(null);
    setSubmitting(true);

    try {
      const res = await fetch(
        `/api/app/applications/${detail.application.id}/transition`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            toStatus,
            reason: reason.trim() || null,
            interviewAt:
              toStatus === "interview_scheduled" && interviewAt
                ? new Date(interviewAt).toISOString()
                : undefined,
            interviewMeetUrl:
              toStatus === "interview_scheduled" && interviewMeetUrl.trim()
                ? interviewMeetUrl.trim()
                : undefined,
            cohortId: toStatus === "enrolled" ? cohortId || null : undefined,
            mentorId: toStatus === "enrolled" ? mentorId || null : undefined,
            paymentPlan: toStatus === "enrolled" ? paymentPlan : undefined,
          }),
        },
      );
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as {
          message?: string;
        };
        setErrorMessage(err.message ?? "Unable to transition application.");
        return;
      }
      const payload = (await res.json()) as {
        ok: true;
        enrolment?: { studentCode: string; mentorLoadWarning: boolean };
      };
      await refreshApplications();
      await openDetail(detail.application.id);
      setStatusMessage(
        payload.enrolment
          ? `Enrolled! Student ${payload.enrolment.studentCode} created.${payload.enrolment.mentorLoadWarning ? " (Warning: mentor has ≥8 active students.)" : ""}`
          : `Application transitioned to '${toStatus}'.`,
      );
    } finally {
      setSubmitting(false);
    }
  }

  const filtered = applications.filter((app) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      app.fullName.toLowerCase().includes(q) ||
      app.email.toLowerCase().includes(q) ||
      app.programmeName.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <section className="surface-card flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search applicant name, email, programme..."
            className="w-64 rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-sm"
          />
          <div className="flex rounded-lg border border-[var(--border-subtle)] bg-white p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setViewMode("kanban")}
              className={`rounded-md px-3 py-1.5 ${viewMode === "kanban" ? "bg-[var(--brand-navy)] text-white" : "text-[var(--ink-secondary)]"}`}
            >
              Pipeline Kanban
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`rounded-md px-3 py-1.5 ${viewMode === "table" ? "bg-[var(--brand-navy)] text-white" : "text-[var(--ink-secondary)]"}`}
            >
              Table ({filtered.length})
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="btn-primary"
        >
          + New Application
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

      {viewMode === "kanban" ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {STAGES.map((stage) => {
            const items = filtered.filter((a) => a.status === stage.key);
            return (
              <section
                key={stage.key}
                className="surface-card flex flex-col gap-3 p-4"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${stage.badge}`}
                  >
                    {stage.label}
                  </span>
                  <span className="text-xs font-bold text-[var(--ink-secondary)]">
                    {items.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {items.length === 0 ? (
                    <p className="text-xs text-[var(--ink-secondary)]">
                      No applications
                    </p>
                  ) : (
                    items.map((app) => (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => void openDetail(app.id)}
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-white p-3 text-left transition hover:border-[var(--brand-teal)]"
                      >
                        <p className="text-sm font-bold text-[var(--brand-navy)]">
                          {app.fullName}
                        </p>
                        <p className="text-xs text-[var(--ink-secondary)]">
                          {app.email}
                        </p>
                        <p className="mt-1 text-xs font-semibold text-[var(--brand-teal)]">
                          {app.programmeName}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <section className="surface-card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-xs uppercase text-[var(--ink-secondary)]">
                <th className="py-2 pr-4">Applicant</th>
                <th className="py-2 pr-4">Programme</th>
                <th className="py-2 pr-4">Stage</th>
                <th className="py-2 pr-4">Source</th>
                <th className="py-2">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((app) => (
                <tr
                  key={app.id}
                  className="border-b border-[var(--border-subtle)]/60"
                >
                  <td className="py-2.5 pr-4">
                    <div className="font-semibold text-[var(--brand-navy)]">
                      {app.fullName}
                    </div>
                    <div className="text-xs text-[var(--ink-secondary)]">
                      {app.email}
                    </div>
                  </td>
                  <td className="py-2.5 pr-4">{app.programmeName}</td>
                  <td className="py-2.5 pr-4">{app.status}</td>
                  <td className="py-2.5 pr-4">{app.source}</td>
                  <td className="py-2.5">
                    <button
                      type="button"
                      onClick={() => void openDetail(app.id)}
                      className="text-xs font-bold text-[var(--brand-teal)] underline"
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {createOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={(e) => void handleCreate(e)}
            className="surface-card w-full max-w-lg space-y-4 bg-white"
          >
            <h2 className="text-lg font-bold text-[var(--brand-navy)]">
              Create Manual Application
            </h2>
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
                Programme *
                <select
                  value={programmeId}
                  onChange={(e) => setProgrammeId(e.target.value)}
                  className="mt-1 w-full rounded border px-3 py-2 text-sm"
                >
                  {programmes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-semibold">
                Source
                <select
                  value={source}
                  onChange={(e) => setSource(e.target.value as StudentSource)}
                  className="mt-1 w-full rounded border px-3 py-2 text-sm"
                >
                  <option value="application">Application</option>
                  <option value="direct">Direct</option>
                  <option value="referral">Referral</option>
                  <option value="import">Import</option>
                </select>
              </label>
              <label className="text-xs font-semibold">
                Research Topic
                <input
                  value={researchTopic}
                  onChange={(e) => setResearchTopic(e.target.value)}
                  className="mt-1 w-full rounded border px-3 py-2 text-sm"
                />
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
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg border px-4 py-2 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="btn-primary"
              >
                {submitting ? "Saving..." : "Create Application"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {detail ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="surface-card max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto bg-white">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-xl font-bold text-[var(--brand-navy)]">
                  {detail.application.fullName}
                </h2>
                <p className="text-sm text-[var(--ink-secondary)]">
                  {detail.application.email} ·{" "}
                  {detail.application.programmeName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetail(null)}
                className="rounded border px-3 py-1 text-xs font-semibold"
              >
                Close
              </button>
            </div>

            {detail.application.enrolledStudentId ? (
              <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm">
                Enrolled!{" "}
                <Link
                  href={`/admin/students/${detail.application.enrolledStudentId}`}
                  className="font-bold text-[var(--brand-teal)] underline"
                >
                  Open Student Profile →
                </Link>
              </div>
            ) : null}

            {ALLOWED_APPLICATION_TRANSITIONS[detail.application.status].length >
            0 ? (
              <form
                onSubmit={(e) => void handleTransition(e)}
                className="space-y-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-4"
              >
                <h3 className="text-sm font-bold text-[var(--brand-navy)]">
                  Advance Stage (Current: {detail.application.status})
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-xs font-semibold">
                    Next Stage
                    <select
                      value={toStatus}
                      onChange={(e) =>
                        setToStatus(e.target.value as ApplicationStatus)
                      }
                      className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
                    >
                      {ALLOWED_APPLICATION_TRANSITIONS[
                        detail.application.status
                      ].map((stage) => (
                        <option key={stage} value={stage}>
                          {stage}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs font-semibold">
                    Reason / Notes
                    <input
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
                    />
                  </label>
                </div>

                {toStatus === "interview_scheduled" ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="text-xs font-semibold">
                      Interview Date & Time *
                      <input
                        required
                        type="datetime-local"
                        value={interviewAt}
                        onChange={(e) => setInterviewAt(e.target.value)}
                        className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
                      />
                    </label>
                    <label className="text-xs font-semibold">
                      Google Meet URL
                      <input
                        placeholder="https://meet.google.com/abc-defg-hij"
                        value={interviewMeetUrl}
                        onChange={(e) => setInterviewMeetUrl(e.target.value)}
                        className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
                      />
                    </label>
                  </div>
                ) : null}

                {toStatus === "enrolled" ? (
                  <div className="grid gap-3 sm:grid-cols-3">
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
                    <label className="text-xs font-semibold">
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
                    <label className="text-xs font-semibold">
                      Payment Plan
                      <select
                        value={paymentPlan}
                        onChange={(e) =>
                          setPaymentPlan(e.target.value as PaymentPlan)
                        }
                        className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
                      >
                        <option value="full">Full</option>
                        <option value="50-50">50-50</option>
                        <option value="3-instalment">3-Instalment</option>
                      </select>
                    </label>
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary"
                >
                  {submitting ? "Updating..." : `Move to ${toStatus}`}
                </button>
              </form>
            ) : null}

            <div>
              <h3 className="text-sm font-bold text-[var(--brand-navy)]">
                Append-Only Status History
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs">
                {detail.statusLog.map((log) => (
                  <li
                    key={log.id}
                    className="rounded border border-[var(--border-subtle)] px-3 py-2"
                  >
                    <span className="font-bold">
                      {log.fromStatus ?? "created"} → {log.toStatus}
                    </span>{" "}
                    · {new Date(log.createdAt).toLocaleString()}
                    {log.reason ? ` · ${log.reason}` : ""}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

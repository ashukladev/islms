"use client";

import type {
  MentorOptionDto,
  ProgrammeDto,
  SessionJoinState,
  SessionStatus,
  SessionSummaryDto,
  StudentSummaryDto,
} from "@incepto/contracts";
import Link from "next/link";
import { useMemo, useState } from "react";

const STATUS_BADGE: Record<SessionStatus, string> = {
  scheduled: "bg-sky-100 text-sky-900",
  completed: "bg-[var(--teal-soft)] text-[var(--brand-teal)]",
  cancelled: "bg-slate-200 text-slate-700",
  no_show: "bg-rose-100 text-rose-800",
};

const JOIN_BADGE: Record<
  SessionJoinState,
  { label: string; className: string }
> = {
  active: {
    label: "Join Active",
    className: "bg-emerald-100 text-emerald-900",
  },
  missing_48h: {
    label: "Missing <48h",
    className: "bg-amber-100 text-amber-900",
  },
  no_url: { label: "No link yet", className: "bg-slate-100 text-slate-600" },
  too_early: { label: "Link Ready", className: "bg-sky-100 text-sky-900" },
  expired: { label: "Expired", className: "bg-slate-100 text-slate-500" },
  closed: { label: "Closed", className: "bg-slate-100 text-slate-500" },
};

const SESSION_TYPES = [
  "Orientation",
  "Discovery",
  "Goal Setting",
  "Skills Audit",
  "Industry Map",
  "Literature Review",
  "Methodology Check-in",
  "Draft Review",
  "Audit Prep",
];

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function toLocalDatetimeInput(iso: string): string {
  const date = new Date(iso);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export function SessionsView({
  initialSessions,
  students,
  programmes,
  mentors,
}: {
  initialSessions: SessionSummaryDto[];
  students: StudentSummaryDto[];
  programmes: ProgrammeDto[];
  mentors: MentorOptionDto[];
}) {
  const [sessions, setSessions] =
    useState<SessionSummaryDto[]>(initialSessions);
  const [selectedStudentId, setSelectedStudentId] = useState<string>("all");
  const [selectedPhaseCode, setSelectedPhaseCode] = useState<string>("all");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Create modal state
  const [showCreate, setShowCreate] = useState(false);
  const [createStudentId, setCreateStudentId] = useState(
    students.find((s) => s.activeEnrolmentId)?.id ?? "",
  );
  const [createPhaseId, setCreatePhaseId] = useState("");
  const [createMentorId, setCreateMentorId] = useState("");
  const [createType, setCreateType] = useState("Goal Setting");
  const [createScheduledAt, setCreateScheduledAt] = useState("");
  const [createDuration, setCreateDuration] = useState(60);
  const [createMeetUrl, setCreateMeetUrl] = useState("");

  // Edit / Meet modal state
  const [editTarget, setEditTarget] = useState<SessionSummaryDto | null>(null);
  const [editScheduledAt, setEditScheduledAt] = useState("");
  const [editType, setEditType] = useState("");
  const [editDuration, setEditDuration] = useState(60);
  const [editMeetUrl, setEditMeetUrl] = useState("");

  // Cancel modal state
  const [cancelTarget, setCancelTarget] = useState<SessionSummaryDto | null>(
    null,
  );
  const [cancelReason, setCancelReason] = useState("");

  const activeStudents = useMemo(
    () => students.filter((s) => Boolean(s.activeEnrolmentId && s.programmeId)),
    [students],
  );

  const selectedCreateStudent = useMemo(
    () => activeStudents.find((s) => s.id === createStudentId) ?? null,
    [activeStudents, createStudentId],
  );

  const createPhases = useMemo(() => {
    if (!selectedCreateStudent?.programmeId) return [];
    const prog = programmes.find(
      (p) => p.id === selectedCreateStudent.programmeId,
    );
    return prog?.phases ?? [];
  }, [programmes, selectedCreateStudent]);

  const studentFilteredSessions = useMemo(() => {
    if (selectedStudentId === "all") return sessions;
    return sessions.filter((s) => s.studentId === selectedStudentId);
  }, [sessions, selectedStudentId]);

  const phaseTabs = useMemo(() => {
    const map = new Map<
      string,
      {
        code: string;
        label: string;
        total: number;
        completed: number;
        phaseNo: number;
      }
    >();
    for (const s of studentFilteredSessions) {
      const existing = map.get(s.blockCode);
      if (existing) {
        existing.total += 1;
        if (s.status === "completed") existing.completed += 1;
      } else {
        map.set(s.blockCode, {
          code: s.blockCode,
          label: `${s.blockCode} · ${s.phaseLabel}`,
          total: 1,
          completed: s.status === "completed" ? 1 : 0,
          phaseNo: s.phaseNo,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.phaseNo - b.phaseNo);
  }, [studentFilteredSessions]);

  const visibleSessions = useMemo(() => {
    if (selectedPhaseCode === "all") return studentFilteredSessions;
    return studentFilteredSessions.filter(
      (s) => s.blockCode === selectedPhaseCode,
    );
  }, [studentFilteredSessions, selectedPhaseCode]);

  const missingMeetCount = useMemo(
    () => sessions.filter((s) => s.status === "scheduled" && !s.meetUrl).length,
    [sessions],
  );

  async function refreshSessions() {
    const res = await fetch("/api/app/sessions", { credentials: "include" });
    if (res.ok) {
      const data = (await res.json()) as { items: SessionSummaryDto[] };
      setSessions(data.items);
    }
  }

  async function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!selectedCreateStudent?.activeEnrolmentId) {
      setError("Select an enrolled student.");
      return;
    }
    const targetPhaseId = createPhaseId || createPhases[0]?.id;
    if (!targetPhaseId) {
      setError("Select a phase/block.");
      return;
    }
    const res = await fetch("/api/app/sessions", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        enrolmentId: selectedCreateStudent.activeEnrolmentId,
        phaseId: targetPhaseId,
        mentorId: createMentorId || selectedCreateStudent.mentorId || null,
        sessionType: createType,
        scheduledAt: new Date(createScheduledAt).toISOString(),
        durationMins: Number(createDuration),
        meetUrl: createMeetUrl.trim() ? createMeetUrl.trim() : null,
      }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setError(
        body?.message ? String(body.message) : "Failed to create session.",
      );
      return;
    }
    setShowCreate(false);
    setCreateMeetUrl("");
    setNotice("Session scheduled.");
    await refreshSessions();
  }

  async function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editTarget) return;
    setError(null);
    setNotice(null);
    setBusyId(editTarget.id);
    const res = await fetch(`/api/app/sessions/${editTarget.id}`, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scheduledAt: new Date(editScheduledAt).toISOString(),
        sessionType: editType,
        durationMins: Number(editDuration),
        meetUrl: editMeetUrl.trim() ? editMeetUrl.trim() : null,
      }),
    });
    setBusyId(null);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setError(
        body?.message ? String(body.message) : "Failed to update session.",
      );
      return;
    }
    setEditTarget(null);
    setNotice("Session updated.");
    await refreshSessions();
  }

  async function handleComplete(sessionId: string) {
    setError(null);
    setNotice(null);
    setBusyId(sessionId);
    const res = await fetch(`/api/app/sessions/${sessionId}/complete`, {
      method: "POST",
      credentials: "include",
    });
    setBusyId(null);
    if (!res.ok) {
      setError("Could not mark session completed.");
      return;
    }
    setNotice("Session marked completed.");
    await refreshSessions();
  }

  async function handleCancelSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!cancelTarget) return;
    setError(null);
    setNotice(null);
    setBusyId(cancelTarget.id);
    const res = await fetch(`/api/app/sessions/${cancelTarget.id}/cancel`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: cancelReason }),
    });
    setBusyId(null);
    if (!res.ok) {
      setError("Cancellation requires a reason (min 3 characters).");
      return;
    }
    setCancelTarget(null);
    setCancelReason("");
    setNotice("Session cancelled.");
    await refreshSessions();
  }

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900"
        >
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          {notice}
        </div>
      )}

      <section className="surface-card flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
            Scholar
            <select
              className="ml-2 rounded-md border border-[var(--border-subtle)] bg-white px-3 py-1.5 text-sm font-normal text-[var(--ink-primary)]"
              value={selectedStudentId}
              onChange={(e) => {
                setSelectedStudentId(e.target.value);
                setSelectedPhaseCode("all");
              }}
            >
              <option value="all">All Scholars ({sessions.length})</option>
              {activeStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.studentCode} · {s.fullName}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/sessions/meet-links"
            className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100"
          >
            Missing Meet Links ({missingMeetCount})
          </Link>
          <Link
            href="/admin/calendar"
            className="rounded-md border border-[var(--border-subtle)] bg-white px-3 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:bg-slate-50"
          >
            Month Calendar
          </Link>
          <button
            type="button"
            onClick={() => {
              setCreatePhaseId(createPhases[0]?.id ?? "");
              setShowCreate(true);
            }}
            className="btn-primary text-xs"
          >
            + Schedule Session
          </button>
        </div>
      </section>

      <section className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedPhaseCode("all")}
          className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
            selectedPhaseCode === "all"
              ? "bg-[var(--brand-navy)] text-white"
              : "bg-white text-[var(--ink-secondary)] border border-[var(--border-subtle)]"
          }`}
        >
          All ({studentFilteredSessions.length})
        </button>
        {phaseTabs.map((tab) => (
          <button
            key={tab.code}
            type="button"
            onClick={() => setSelectedPhaseCode(tab.code)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
              selectedPhaseCode === tab.code
                ? "bg-[var(--brand-navy)] text-white"
                : "bg-white text-[var(--ink-secondary)] border border-[var(--border-subtle)]"
            }`}
          >
            {tab.label} ({tab.completed}/{tab.total})
          </button>
        ))}
      </section>

      <section className="surface-card overflow-x-auto p-0">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] bg-slate-50 text-xs font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
              <th className="px-4 py-3">#</th>
              <th className="px-4 py-3">Date &amp; Time</th>
              <th className="px-4 py-3">Scholar</th>
              <th className="px-4 py-3">Phase / Block</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Mentor</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Meet Link</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {visibleSessions.length === 0 ? (
              <tr>
                <td
                  colSpan={9}
                  className="px-4 py-8 text-center text-sm text-[var(--ink-secondary)]"
                >
                  No mentoring sessions found for this filter.
                </td>
              </tr>
            ) : (
              visibleSessions.map((session) => {
                const joinMeta = JOIN_BADGE[session.joinState];
                return (
                  <tr key={session.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-[var(--brand-navy)]">
                      {session.sessionLabel}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-xs">
                      {formatDateTime(session.scheduledAt)}
                      <span className="ml-1 text-[var(--ink-secondary)]">
                        ({session.durationMins}m)
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[var(--ink-primary)]">
                        {session.studentName}
                      </div>
                      <div className="text-xs text-[var(--ink-secondary)]">
                        {session.studentCode} · {session.programmeName}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className="font-semibold">{session.blockCode}</span>{" "}
                      · {session.phaseLabel}
                    </td>
                    <td className="px-4 py-3 text-xs">{session.sessionType}</td>
                    <td className="px-4 py-3 text-xs">
                      {session.mentorName ?? "Unassigned"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          session.isUpcoming
                            ? "bg-indigo-100 text-indigo-900"
                            : STATUS_BADGE[session.status]
                        }`}
                      >
                        {session.isUpcoming ? "Upcoming" : session.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {session.joinState === "active" && session.meetUrl ? (
                        <a
                          href={session.meetUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          Join Meet
                        </a>
                      ) : (
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${joinMeta.className}`}
                        >
                          {joinMeta.label}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/admin/sessions/${session.id}/notes`}
                          className="rounded border border-[var(--border-subtle)] px-2 py-1 text-xs font-semibold text-[var(--ink-primary)] hover:bg-slate-100"
                        >
                          Notes{session.hasNotes ? " ✓" : ""}
                        </Link>
                        {session.status === "scheduled" && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditTarget(session);
                                setEditScheduledAt(
                                  toLocalDatetimeInput(session.scheduledAt),
                                );
                                setEditType(session.sessionType);
                                setEditDuration(session.durationMins);
                                setEditMeetUrl(session.meetUrl ?? "");
                              }}
                              className="rounded border border-[var(--border-subtle)] px-2 py-1 text-xs font-semibold hover:bg-slate-100"
                            >
                              Edit / Meet
                            </button>
                            <button
                              type="button"
                              disabled={busyId === session.id}
                              onClick={() => handleComplete(session.id)}
                              className="rounded border border-emerald-300 bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
                            >
                              Complete
                            </button>
                            <button
                              type="button"
                              onClick={() => setCancelTarget(session)}
                              className="rounded border border-rose-200 px-2 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                            >
                              Cancel
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </section>

      {showCreate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Schedule Session"
        >
          <form
            onSubmit={handleCreateSubmit}
            className="w-full max-w-lg space-y-4 rounded-xl bg-white p-6 shadow-xl"
          >
            <h2 className="text-lg font-bold text-[var(--brand-navy)]">
              Schedule Mentoring Session
            </h2>
            <label className="block text-xs font-semibold">
              Scholar
              <select
                required
                className="mt-1 w-full rounded-md border border-[var(--border-subtle)] px-3 py-2 text-sm"
                value={createStudentId}
                onChange={(e) => {
                  setCreateStudentId(e.target.value);
                  setCreatePhaseId("");
                }}
              >
                <option value="">Select scholar…</option>
                {activeStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.studentCode} · {s.fullName} ({s.programmeName})
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-semibold">
              Phase / Block
              <select
                required
                className="mt-1 w-full rounded-md border border-[var(--border-subtle)] px-3 py-2 text-sm"
                value={createPhaseId || createPhases[0]?.id || ""}
                onChange={(e) => setCreatePhaseId(e.target.value)}
              >
                {createPhases.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.blockCode} · {p.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-semibold">
                Session Type
                <select
                  className="mt-1 w-full rounded-md border border-[var(--border-subtle)] px-3 py-2 text-sm"
                  value={createType}
                  onChange={(e) => setCreateType(e.target.value)}
                >
                  {SESSION_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-semibold">
                Mentor Override
                <select
                  className="mt-1 w-full rounded-md border border-[var(--border-subtle)] px-3 py-2 text-sm"
                  value={createMentorId}
                  onChange={(e) => setCreateMentorId(e.target.value)}
                >
                  <option value="">Default (enrolment mentor)</option>
                  {mentors.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-semibold">
                Date &amp; Time
                <input
                  required
                  type="datetime-local"
                  className="mt-1 w-full rounded-md border border-[var(--border-subtle)] px-3 py-2 text-sm"
                  value={createScheduledAt}
                  onChange={(e) => setCreateScheduledAt(e.target.value)}
                />
              </label>
              <label className="block text-xs font-semibold">
                Duration (mins)
                <input
                  required
                  type="number"
                  min={15}
                  max={240}
                  className="mt-1 w-full rounded-md border border-[var(--border-subtle)] px-3 py-2 text-sm"
                  value={createDuration}
                  onChange={(e) => setCreateDuration(Number(e.target.value))}
                />
              </label>
            </div>

            <label className="block text-xs font-semibold">
              Google Meet URL (optional)
              <input
                type="url"
                placeholder="https://meet.google.com/abc-defg-hij"
                className="mt-1 w-full rounded-md border border-[var(--border-subtle)] px-3 py-2 text-sm"
                value={createMeetUrl}
                onChange={(e) => setCreateMeetUrl(e.target.value)}
              />
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-md border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold"
              >
                Close
              </button>
              <button type="submit" className="btn-primary text-xs">
                Schedule Session
              </button>
            </div>
          </form>
        </div>
      )}

      {editTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Edit Session"
        >
          <form
            onSubmit={handleEditSubmit}
            className="w-full max-w-md space-y-4 rounded-xl bg-white p-6 shadow-xl"
          >
            <h2 className="text-lg font-bold text-[var(--brand-navy)]">
              Edit {editTarget.sessionLabel} · {editTarget.studentName}
            </h2>
            <label className="block text-xs font-semibold">
              Date &amp; Time
              <input
                required
                type="datetime-local"
                className="mt-1 w-full rounded-md border border-[var(--border-subtle)] px-3 py-2 text-sm"
                value={editScheduledAt}
                onChange={(e) => setEditScheduledAt(e.target.value)}
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-semibold">
                Session Type
                <input
                  required
                  type="text"
                  className="mt-1 w-full rounded-md border border-[var(--border-subtle)] px-3 py-2 text-sm"
                  value={editType}
                  onChange={(e) => setEditType(e.target.value)}
                />
              </label>
              <label className="block text-xs font-semibold">
                Duration (mins)
                <input
                  required
                  type="number"
                  min={15}
                  max={240}
                  className="mt-1 w-full rounded-md border border-[var(--border-subtle)] px-3 py-2 text-sm"
                  value={editDuration}
                  onChange={(e) => setEditDuration(Number(e.target.value))}
                />
              </label>
            </div>
            <label className="block text-xs font-semibold">
              Google Meet URL
              <input
                type="url"
                placeholder="https://meet.google.com/abc-defg-hij"
                className="mt-1 w-full rounded-md border border-[var(--border-subtle)] px-3 py-2 text-sm"
                value={editMeetUrl}
                onChange={(e) => setEditMeetUrl(e.target.value)}
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="rounded-md border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold"
              >
                Close
              </button>
              <button type="submit" className="btn-primary text-xs">
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {cancelTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Cancel Session"
        >
          <form
            onSubmit={handleCancelSubmit}
            className="w-full max-w-md space-y-4 rounded-xl bg-white p-6 shadow-xl"
          >
            <h2 className="text-lg font-bold text-rose-800">
              Cancel {cancelTarget.sessionLabel} · {cancelTarget.studentName}
            </h2>
            <label className="block text-xs font-semibold">
              Cancellation Reason (required)
              <textarea
                required
                minLength={3}
                rows={3}
                className="mt-1 w-full rounded-md border border-[var(--border-subtle)] px-3 py-2 text-sm"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="rounded-md border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold"
              >
                Keep Session
              </button>
              <button
                type="submit"
                className="rounded-md bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800"
              >
                Confirm Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

"use client";

import type { SessionNotesDto, SessionSummaryDto } from "@incepto/contracts";
import Link from "next/link";
import { useState } from "react";

export function SessionNotesView({
  session,
  initialNotes,
}: {
  session: SessionSummaryDto;
  initialNotes: SessionNotesDto | null;
}) {
  const [notes, setNotes] = useState<SessionNotesDto | null>(initialNotes);
  const [studentFeedback, setStudentFeedback] = useState(
    initialNotes?.studentFeedback ?? "",
  );
  const [internalNotes, setInternalNotes] = useState(
    initialNotes?.internalNotes ?? "",
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);

    const res = await fetch(`/api/app/sessions/${session.id}/notes`, {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        studentFeedback: studentFeedback.trim() || null,
        internalNotes: internalNotes.trim() || null,
      }),
    });
    setSaving(false);

    if (!res.ok) {
      setError("Failed to save session notes.");
      return;
    }

    const updated = (await res.json()) as SessionNotesDto;
    setNotes(updated);
    setNotice(`Saved notes (Version ${updated.version}).`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/sessions"
          className="text-xs font-semibold text-[var(--brand-navy)] hover:underline"
        >
          ← Back to Sessions
        </Link>
        <div className="text-xs text-[var(--ink-secondary)]">
          {session.blockCode} · {session.phaseLabel} ·{" "}
          {new Date(session.scheduledAt).toLocaleString("en-IN")}
        </div>
      </div>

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

      <form onSubmit={handleSave} className="grid gap-6 lg:grid-cols-2">
        <section className="surface-card border-l-4 border-l-emerald-500 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-emerald-950">
              Student Feedback
            </h2>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-900">
              Visible to Student
            </span>
          </div>
          <p className="text-xs text-emerald-800">
            Included in the student API response. Keep it constructive and
            scholar-appropriate.
          </p>
          <textarea
            rows={8}
            aria-label="Student Feedback"
            className="w-full rounded-md border border-emerald-200 bg-white p-3 text-sm"
            placeholder="Write constructive feedback visible to the scholar…"
            value={studentFeedback}
            onChange={(e) => setStudentFeedback(e.target.value)}
          />
        </section>

        <section className="surface-card border-l-4 border-l-rose-500 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-rose-950">
              Internal Notes
            </h2>
            <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-900">
              Mentor &amp; Admin Only
            </span>
          </div>
          <p className="rounded bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-900">
            NEVER included in student API responses. Column-excluded and
            role-gated at API &amp; Policy layer.
          </p>
          <textarea
            rows={8}
            aria-label="Internal Notes"
            className="w-full rounded-md border border-rose-200 bg-white p-3 text-sm"
            placeholder="Private mentor/admin observations, risk flags, coaching plan…"
            value={internalNotes}
            onChange={(e) => setInternalNotes(e.target.value)}
          />
        </section>

        <div className="lg:col-span-2 flex items-center justify-between">
          <span className="text-xs text-[var(--ink-secondary)]">
            {notes
              ? `Current Version: v${notes.version}`
              : "No notes saved yet"}
          </span>
          <button
            type="submit"
            disabled={saving}
            className="btn-primary text-xs"
          >
            {saving ? "Saving…" : "Save Dual Notes"}
          </button>
        </div>
      </form>

      <section className="surface-card space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
          Note Version History (Append-Only Log)
        </h3>
        {!notes || notes.history.length === 0 ? (
          <p className="text-xs text-[var(--ink-secondary)]">
            Prior versions appear here automatically whenever notes are updated.
          </p>
        ) : (
          <div className="space-y-3">
            {notes.history.map((entry) => (
              <div
                key={entry.id}
                className="rounded-lg border border-[var(--border-subtle)] bg-slate-50 p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between font-semibold text-[var(--brand-navy)]">
                  <span>Version v{entry.version}</span>
                  <span>
                    {new Date(entry.editedAt).toLocaleString("en-IN")} ·{" "}
                    {entry.editedByName ?? "Staff"}
                  </span>
                </div>
                <p className="text-[var(--ink-primary)]">
                  <strong>Student Feedback:</strong>{" "}
                  {entry.studentFeedback ?? "—"}
                </p>
                <p className="text-rose-900">
                  <strong>Internal Notes:</strong> {entry.internalNotes ?? "—"}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

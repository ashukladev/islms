"use client";

import type { SessionSummaryDto } from "@incepto/contracts";
import Link from "next/link";
import { useState } from "react";

export function MeetLinksView({
  initialSessions,
}: {
  initialSessions: SessionSummaryDto[];
}) {
  const [sessions, setSessions] =
    useState<SessionSummaryDto[]>(initialSessions);
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  async function handleSave(session: SessionSummaryDto) {
    const meetUrl = (inputs[session.id] ?? "").trim();
    if (!meetUrl) {
      setError("Paste a Google Meet URL first.");
      return;
    }
    setError(null);
    setNotice(null);
    setSavingId(session.id);

    const res = await fetch(`/api/app/sessions/${session.id}/meet-url`, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ meetUrl }),
    });
    setSavingId(null);

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setError(
        body?.message
          ? String(body.message)
          : "Invalid Google Meet URL. Expected https://meet.google.com/xxx-xxxx-xxx",
      );
      return;
    }

    setSessions((prev) => prev.filter((item) => item.id !== session.id));
    setNotice(
      `Saved Google Meet URL for ${session.sessionLabel} (${session.studentName}).`,
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/admin/sessions"
          className="text-xs font-semibold text-[var(--brand-navy)] hover:underline"
        >
          ← Back to All Sessions
        </Link>
        <span className="text-xs text-[var(--ink-secondary)]">
          Format: https://meet.google.com/xxx-xxxx-xxx
        </span>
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

      {sessions.length === 0 ? (
        <section className="surface-card text-center py-10">
          <h2 className="text-base font-bold text-[var(--brand-navy)]">
            All scheduled sessions have Google Meet links
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            No upcoming sessions are missing a Meet URL.
          </p>
        </section>
      ) : (
        <div className="space-y-3">
          {sessions.map((session) => (
            <section
              key={session.id}
              className="surface-card flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[var(--brand-navy)]">
                    {session.sessionLabel}
                  </span>
                  <span className="font-semibold text-[var(--ink-primary)]">
                    {session.studentName}
                  </span>
                  {session.joinState === "missing_48h" && (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                      48h Alert
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                  {new Date(session.scheduledAt).toLocaleString("en-IN")} ·{" "}
                  {session.sessionType} · Mentor:{" "}
                  {session.mentorName ?? "Unassigned"}
                </p>
              </div>

              <div className="flex flex-1 min-w-[280px] max-w-md items-center gap-2">
                <input
                  type="url"
                  aria-label={`Google Meet URL for ${session.sessionLabel}`}
                  placeholder="https://meet.google.com/abc-defg-hij"
                  className="w-full rounded-md border border-[var(--border-subtle)] px-3 py-2 text-sm"
                  value={inputs[session.id] ?? ""}
                  onChange={(e) =>
                    setInputs((prev) => ({
                      ...prev,
                      [session.id]: e.target.value,
                    }))
                  }
                />
                <button
                  type="button"
                  disabled={savingId === session.id}
                  onClick={() => handleSave(session)}
                  className="btn-primary whitespace-nowrap text-xs"
                >
                  {savingId === session.id ? "Saving…" : "Save Meet URL"}
                </button>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

"use client";

import type {
  CohortSummaryDto,
  NotificationDto,
  NotificationRecipientPreviewResponse,
  NotificationsListResponse,
  StudentSummaryDto,
} from "@incepto/contracts";
import { type FormEvent, useState } from "react";

export function NotificationsView({
  initialData,
  students,
  cohorts,
}: {
  initialData: NotificationsListResponse;
  students: StudentSummaryDto[];
  cohorts: CohortSummaryDto[];
}) {
  const [items, setItems] = useState<NotificationDto[]>(initialData.items);
  const [target, setTarget] = useState<"student" | "cohort" | "all_active">(
    "all_active",
  );
  const [studentId, setStudentId] = useState<string>(students[0]?.id ?? "");
  const [cohortId, setCohortId] = useState<string>(cohorts[0]?.id ?? "");
  const [title, setTitle] = useState<string>("");
  const [body, setBody] = useState<string>("");
  const [preview, setPreview] =
    useState<NotificationRecipientPreviewResponse | null>(null);
  const [busy, setBusy] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  async function refresh() {
    const res = await fetch("/api/app/notifications", {
      credentials: "include",
    });
    if (res.ok) {
      const data = (await res.json()) as NotificationsListResponse;
      setItems(data.items);
    }
  }

  async function handlePreview() {
    setErrorMessage(null);
    const res = await fetch("/api/app/notifications/preview", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        target,
        ...(target === "student" ? { studentId } : {}),
        ...(target === "cohort" ? { cohortId } : {}),
      }),
    });
    if (res.ok) {
      setPreview((await res.json()) as NotificationRecipientPreviewResponse);
    }
  }

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/app/notifications/manual", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target,
          ...(target === "student" ? { studentId } : {}),
          ...(target === "cohort" ? { cohortId } : {}),
          title,
          body,
        }),
      });
      if (!res.ok) {
        throw new Error("Failed to send notification.");
      }
      const result = (await res.json()) as { sentCount: number };
      setTitle("");
      setBody("");
      setPreview(null);
      setStatusMessage(`Sent notification to ${result.sentCount} scholar(s).`);
      await refresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Send failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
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

      <form
        onSubmit={(e) => void handleSend(e)}
        className="surface-card space-y-4"
      >
        <h2 className="text-base font-bold text-[var(--brand-navy)]">
          Send In-App Notification (§14A)
        </h2>
        <div className="grid gap-3 md:grid-cols-2">
          <label className="block text-xs font-semibold">
            Recipient Scope
            <select
              value={target}
              onChange={(e) => {
                setTarget(
                  e.target.value as "student" | "cohort" | "all_active",
                );
                setPreview(null);
              }}
              className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
            >
              <option value="all_active">All Active Scholars</option>
              <option value="cohort">Specific Cohort</option>
              <option value="student">Single Scholar</option>
            </select>
          </label>

          {target === "student" ? (
            <label className="block text-xs font-semibold">
              Scholar
              <select
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} ({s.studentCode})
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          {target === "cohort" ? (
            <label className="block text-xs font-semibold">
              Cohort
              <select
                value={cohortId}
                onChange={(e) => setCohortId(e.target.value)}
                className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
              >
                {cohorts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <label className="block text-xs font-semibold md:col-span-2">
            Title *
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Research Proposal Review Window Open"
              className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
            />
          </label>

          <label className="block text-xs font-semibold md:col-span-2">
            Message *
            <textarea
              required
              rows={2}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Notification details…"
              className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void handlePreview()}
            className="rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-xs font-bold text-[var(--brand-navy)]"
          >
            Preview Recipients
          </button>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-[var(--brand-navy)] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
          >
            {busy ? "Sending…" : "Send Notification"}
          </button>
          {preview ? (
            <span className="text-xs font-semibold text-[var(--brand-teal)]">
              {preview.count} recipient(s):{" "}
              {preview.recipients.map((r) => r.fullName).join(", ") || "None"}
            </span>
          ) : null}
        </div>
      </form>

      <section className="surface-card space-y-3">
        <h2 className="text-base font-bold text-[var(--brand-navy)]">
          Notification Log
        </h2>
        <ul className="space-y-2 text-xs">
          {items.length === 0 ? (
            <li className="text-[var(--ink-secondary)]">
              No notifications recorded yet.
            </li>
          ) : (
            items.map((n) => (
              <li
                key={n.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--border-subtle)] px-3 py-2"
              >
                <div>
                  <span className="font-bold text-[var(--brand-navy)]">
                    {n.title}
                  </span>{" "}
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px]">
                    {n.type}
                  </span>
                  {n.adminOnly ? (
                    <span className="ml-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                      Admin Only
                    </span>
                  ) : null}
                  <p className="text-[var(--ink-secondary)]">{n.body}</p>
                </div>
                <span className="text-[var(--ink-secondary)]">
                  {n.studentName ?? "System"} ·{" "}
                  {new Date(n.createdAt).toLocaleString()}
                </span>
              </li>
            ))
          )}
        </ul>
      </section>
    </div>
  );
}

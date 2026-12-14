"use client";

import type {
  AssessmentReviewDto,
  AssessmentsListResponse,
  AssessmentThreshold,
  StudentSummaryDto,
} from "@incepto/contracts";
import { type FormEvent, useMemo, useState } from "react";

export function AssessmentsView({
  initialData,
  students,
  isAdmin,
}: {
  initialData: AssessmentsListResponse;
  students: StudentSummaryDto[];
  isAdmin: boolean;
}) {
  const [items, setItems] = useState<AssessmentReviewDto[]>(initialData.items);
  const [tab, setTab] = useState<"all" | AssessmentThreshold>("all");
  const [enrolmentId, setEnrolmentId] = useState<string>(
    students[0]?.activeEnrolmentId ?? "",
  );
  const [threshold, setThreshold] = useState<AssessmentThreshold>("t1");
  const [submissionSummary, setSubmissionSummary] = useState<string>("");
  const [reviewTarget, setReviewTarget] = useState<AssessmentReviewDto | null>(
    null,
  );
  const [reviewStatus, setReviewStatus] = useState<
    "approved" | "revisions_required" | "rejected"
  >("approved");
  const [score, setScore] = useState<string>("85");
  const [reviewerNotes, setReviewerNotes] = useState<string>("");
  const [busy, setBusy] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const studentsWithEnrolment = useMemo(
    () => students.filter((s) => Boolean(s.activeEnrolmentId)),
    [students],
  );

  const visibleItems = useMemo(() => {
    if (tab === "all") return items;
    return items.filter((i) => i.threshold === tab);
  }, [items, tab]);

  async function refresh() {
    const res = await fetch("/api/app/assessments", { credentials: "include" });
    if (res.ok) {
      const data = (await res.json()) as AssessmentsListResponse;
      setItems(data.items);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!enrolmentId) return;
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/app/assessments", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enrolmentId,
          threshold,
          submissionSummary,
        }),
      });
      if (!res.ok) {
        throw new Error("Failed to submit assessment.");
      }
      setSubmissionSummary("");
      setStatusMessage("Assessment submitted to review queue.");
      await refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Submission failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleReview(e: FormEvent) {
    e.preventDefault();
    if (!reviewTarget) return;
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const parsedScore = score.trim() ? Number.parseInt(score, 10) : null;
      const res = await fetch(
        `/api/app/assessments/${reviewTarget.id}/review`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: reviewStatus,
            score: Number.isNaN(parsedScore) ? null : parsedScore,
            reviewerNotes,
          }),
        },
      );
      if (!res.ok) {
        throw new Error("Failed to save assessment review.");
      }
      setReviewTarget(null);
      setReviewerNotes("");
      setStatusMessage("Assessment review recorded.");
      await refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Review failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["all", "All Assessments"],
            ["t1", "Threshold 1"],
            ["t2", "Threshold 2"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
              tab === key
                ? "bg-[var(--brand-navy)] text-white"
                : "border border-[var(--border-subtle)] bg-white text-[var(--brand-navy)]"
            }`}
          >
            {label}
          </button>
        ))}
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

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="surface-card space-y-3"
      >
        <h2 className="text-base font-bold text-[var(--brand-navy)]">
          Submit Threshold 1 / Threshold 2 for Review
        </h2>
        <div className="grid gap-3 md:grid-cols-2">
          <label className="block text-xs font-semibold">
            Scholar (Active Enrolment)
            <select
              required
              value={enrolmentId}
              onChange={(e) => setEnrolmentId(e.target.value)}
              className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
            >
              <option value="">Select scholar…</option>
              {studentsWithEnrolment.map((s) => (
                <option key={s.id} value={s.activeEnrolmentId ?? ""}>
                  {s.fullName} ({s.studentCode})
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-semibold">
            Threshold
            <select
              value={threshold}
              onChange={(e) =>
                setThreshold(e.target.value as AssessmentThreshold)
              }
              className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
            >
              <option value="t1">Threshold 1</option>
              <option value="t2">Threshold 2</option>
            </select>
          </label>
          <label className="block text-xs font-semibold md:col-span-2">
            Submission Summary *
            <textarea
              required
              minLength={5}
              rows={2}
              value={submissionSummary}
              onChange={(e) => setSubmissionSummary(e.target.value)}
              placeholder="Summarize research readiness or threshold deliverables…"
              className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
            />
          </label>
        </div>
        <button
          type="submit"
          disabled={busy || !enrolmentId}
          className="rounded-lg bg-[var(--brand-navy)] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
        >
          Submit for Review
        </button>
      </form>

      {reviewTarget && isAdmin ? (
        <form
          onSubmit={(e) => void handleReview(e)}
          className="surface-card space-y-3 border-2 border-[var(--brand-navy)]"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--brand-navy)]">
              Review {reviewTarget.threshold.toUpperCase()} ·{" "}
              {reviewTarget.studentName}
            </h2>
            <button
              type="button"
              onClick={() => setReviewTarget(null)}
              className="text-xs font-semibold underline"
            >
              Cancel
            </button>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <label className="block text-xs font-semibold">
              Decision
              <select
                value={reviewStatus}
                onChange={(e) =>
                  setReviewStatus(
                    e.target.value as
                      | "approved"
                      | "revisions_required"
                      | "rejected",
                  )
                }
                className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
              >
                <option value="approved">Approved</option>
                <option value="revisions_required">Revisions Required</option>
                <option value="rejected">Rejected</option>
              </select>
            </label>
            <label className="block text-xs font-semibold">
              Score (0–100, optional)
              <input
                type="number"
                min={0}
                max={100}
                value={score}
                onChange={(e) => setScore(e.target.value)}
                className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
              />
            </label>
            <label className="block text-xs font-semibold md:col-span-2">
              Reviewer Notes *
              <textarea
                required
                minLength={5}
                rows={2}
                value={reviewerNotes}
                onChange={(e) => setReviewerNotes(e.target.value)}
                className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
              />
            </label>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-[var(--brand-navy)] px-4 py-2 text-xs font-bold text-white"
          >
            Save Review Decision
          </button>
        </form>
      ) : null}

      <section className="surface-card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] text-xs uppercase text-[var(--ink-secondary)]">
              <th className="py-2 pr-4">Scholar</th>
              <th className="py-2 pr-4">Programme</th>
              <th className="py-2 pr-4">Threshold</th>
              <th className="py-2 pr-4">Status</th>
              <th className="py-2 pr-4">Score</th>
              <th className="py-2 pr-4">Summary</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {visibleItems.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="py-6 text-center text-xs text-[var(--ink-secondary)]"
                >
                  No assessment reviews queued.
                </td>
              </tr>
            ) : (
              visibleItems.map((item) => (
                <tr
                  key={item.id}
                  className="border-b border-[var(--border-subtle)]/60"
                >
                  <td className="py-3 pr-4 font-semibold text-[var(--brand-navy)]">
                    {item.studentName} ({item.studentCode})
                  </td>
                  <td className="py-3 pr-4 text-xs">{item.programmeName}</td>
                  <td className="py-3 pr-4 text-xs font-bold uppercase">
                    {item.threshold}
                  </td>
                  <td className="py-3 pr-4">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                        item.status === "approved"
                          ? "bg-emerald-100 text-emerald-900"
                          : item.status === "rejected"
                            ? "bg-rose-100 text-rose-900"
                            : "bg-amber-100 text-amber-900"
                      }`}
                    >
                      {item.status.replace("_", " ")}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-xs">
                    {item.score !== null ? `${item.score}/100` : "—"}
                  </td>
                  <td className="py-3 pr-4 text-xs">
                    {item.submissionSummary ?? "—"}
                  </td>
                  <td className="py-3">
                    {isAdmin ? (
                      <button
                        type="button"
                        onClick={() => {
                          setReviewTarget(item);
                          setReviewerNotes(item.reviewerNotes ?? "");
                        }}
                        className="rounded border border-[var(--border-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--brand-navy)]"
                      >
                        Review
                      </button>
                    ) : (
                      <span className="text-xs text-[var(--ink-secondary)]">
                        Admin review
                      </span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}

"use client";

import type {
  CohortSeason,
  CohortStatus,
  CohortSummaryDto,
  MentorOptionDto,
  ProgrammeDto,
} from "@incepto/contracts";
import { useState } from "react";

const SEASON_META: Record<
  CohortSeason,
  { label: string; months: string; start: string; end: string }
> = {
  winter: { label: "Winter", months: "Jan–Mar", start: "01-01", end: "03-31" },
  spring: { label: "Spring", months: "Apr–Jun", start: "04-01", end: "06-30" },
  summer: { label: "Summer", months: "Jul–Sep", start: "07-01", end: "09-30" },
  autumn: { label: "Autumn", months: "Oct–Dec", start: "10-01", end: "12-31" },
};

const STATUS_BADGE: Record<CohortStatus, string> = {
  open: "bg-sky-100 text-sky-900",
  active: "bg-[var(--teal-soft)] text-[var(--brand-teal)]",
  completing: "bg-[var(--gold-soft)] text-[var(--brand-navy)]",
  closed: "bg-slate-200 text-slate-800",
  archived: "bg-slate-100 text-slate-500",
};

export function CohortsView({
  initialCohorts,
  mentors,
  programmes,
}: {
  initialCohorts: CohortSummaryDto[];
  mentors: MentorOptionDto[];
  programmes: ProgrammeDto[];
}) {
  const [cohorts, setCohorts] = useState<CohortSummaryDto[]>(initialCohorts);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Create Cohort modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [season, setSeason] = useState<CohortSeason>("autumn");
  const [year, setYear] = useState<number>(2026);
  const [programmeId, setProgrammeId] = useState<string>("");
  const [capacity, setCapacity] = useState<string>("12");
  const [defaultMentorId, setDefaultMentorId] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);

  // Assign Mentor modal state
  const [assignCohort, setAssignCohort] = useState<CohortSummaryDto | null>(
    null,
  );
  const [assignMentorId, setAssignMentorId] = useState<string>(
    mentors[0]?.id ?? "",
  );

  const previewMeta = SEASON_META[season];
  const previewName = `${previewMeta.label} ${year}`;
  const selectedProgramme = programmes.find((p) => p.id === programmeId);

  async function refreshCohorts() {
    const res = await fetch("/api/app/cohorts", { credentials: "include" });
    if (!res.ok) {
      return;
    }
    const payload = (await res.json()) as { cohorts: CohortSummaryDto[] };
    setCohorts(payload.cohorts);
  }

  async function handleCreateCohort(event: React.FormEvent) {
    event.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    setSubmitting(true);

    try {
      const capNum = capacity.trim() ? Number(capacity.trim()) : null;
      const res = await fetch("/api/app/cohorts", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          season,
          year: Number(year),
          programmeId: programmeId || null,
          capacity: capNum,
          defaultMentorId: defaultMentorId || null,
        }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as {
          message?: string;
        };
        setErrorMessage(err.message ?? "Unable to create cohort.");
        return;
      }
      await refreshCohorts();
      setCreateOpen(false);
      setStatusMessage(`Created cohort "${previewName}".`);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(
    cohortId: string,
    nextStatus: CohortStatus,
  ) {
    setErrorMessage(null);
    setStatusMessage(null);
    const res = await fetch(`/api/app/cohorts/${cohortId}`, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (!res.ok) {
      setErrorMessage("Failed to update cohort status.");
      return;
    }
    await refreshCohorts();
    setStatusMessage("Cohort status updated.");
  }

  async function handleBulkAssignMentor(event: React.FormEvent) {
    event.preventDefault();
    if (!assignCohort || !assignMentorId) {
      return;
    }
    setErrorMessage(null);
    setStatusMessage(null);
    setSubmitting(true);

    try {
      const res = await fetch(
        `/api/app/cohorts/${assignCohort.id}/assign-mentor`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mentorId: assignMentorId }),
        },
      );
      if (!res.ok) {
        setErrorMessage("Failed to assign default mentor.");
        return;
      }
      const data = (await res.json()) as { updatedEnrolments: number };
      await refreshCohorts();
      setAssignCohort(null);
      setStatusMessage(
        `Assigned default mentor (${data.updatedEnrolments} active enrolments updated).`,
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="surface-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="eyebrow m-0">§20D · COHORT MANAGEMENT</p>
            <h2 className="mt-1 text-xl font-bold text-[var(--brand-navy)]">
              Academic Cohorts
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setErrorMessage(null);
              setCreateOpen(true);
            }}
            className="btn-primary px-4 py-2 text-xs font-bold"
          >
            + Create New Cohort
          </button>
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800"
          >
            {errorMessage}
          </div>
        ) : null}

        {statusMessage ? (
          <div
            role="status"
            className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800"
          >
            {statusMessage}
          </div>
        ) : null}

        {cohorts.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-[var(--border-subtle)] p-6 text-center">
            <p className="text-sm font-semibold text-[var(--brand-navy)]">
              No cohorts created yet
            </p>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Create your first seasonal intake cohort (Winter, Spring, Summer,
              or Autumn) to group students and assign default mentors.
            </p>
          </div>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--ink-secondary)]">
                  <th className="py-2.5 pr-3 font-bold">Cohort</th>
                  <th className="py-2.5 pr-3 font-bold">Programme</th>
                  <th className="py-2.5 pr-3 font-bold">Intake Window</th>
                  <th className="py-2.5 pr-3 font-bold">Students</th>
                  <th className="py-2.5 pr-3 font-bold">Avg Progress</th>
                  <th className="py-2.5 pr-3 font-bold">Default Mentor</th>
                  <th className="py-2.5 pr-3 font-bold">Status</th>
                  <th className="py-2.5 pr-3 font-bold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {cohorts.map((cohort) => (
                  <tr
                    key={cohort.id}
                    className="border-b border-[var(--border-subtle)]/60"
                  >
                    <td className="py-3 pr-3 font-bold text-[var(--brand-navy)]">
                      {cohort.name}
                    </td>
                    <td className="py-3 pr-3 text-[var(--ink-primary)]">
                      {cohort.programmeName ?? (
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                          Mixed Cohort
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-3 font-mono text-[11px] text-[var(--ink-secondary)]">
                      {cohort.startsAt} → {cohort.endsAt}
                    </td>
                    <td className="py-3 pr-3">
                      <span className="font-semibold text-[var(--brand-navy)]">
                        {cohort.studentCount}
                        {cohort.capacity !== null
                          ? ` / ${cohort.capacity}`
                          : ""}
                      </span>
                      {cohort.capacityWarning ? (
                        <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                          At capacity
                        </span>
                      ) : null}
                    </td>
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-200">
                          <div
                            className="h-full bg-[var(--brand-teal)]"
                            style={{ width: `${cohort.avgProgress}%` }}
                          />
                        </div>
                        <span className="font-semibold text-[var(--ink-secondary)]">
                          {cohort.avgProgress}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3 pr-3 text-[var(--ink-secondary)]">
                      {cohort.defaultMentorName ?? "Unassigned"}
                    </td>
                    <td className="py-3 pr-3">
                      <select
                        aria-label={`Status for ${cohort.name}`}
                        value={cohort.status}
                        onChange={(e) =>
                          handleStatusChange(
                            cohort.id,
                            e.target.value as CohortStatus,
                          )
                        }
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${STATUS_BADGE[cohort.status]}`}
                      >
                        <option value="open">Open</option>
                        <option value="active">Active</option>
                        <option value="completing">Completing</option>
                        <option value="closed">Closed</option>
                        <option value="archived">Archived</option>
                      </select>
                    </td>
                    <td className="py-3 pr-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setAssignCohort(cohort);
                            setAssignMentorId(
                              cohort.defaultMentorId ?? mentors[0]?.id ?? "",
                            );
                          }}
                          className="rounded border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] font-semibold text-[var(--brand-navy)] hover:bg-slate-50"
                        >
                          Assign Mentor
                        </button>
                        <a
                          href={`/api/app/cohorts/${cohort.id}/export`}
                          download
                          className="rounded border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] font-semibold text-[var(--brand-teal)] hover:bg-slate-50"
                        >
                          Export CSV
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Create Cohort Modal */}
      {createOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-cohort-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <form
            onSubmit={handleCreateCohort}
            className="surface-card w-full max-w-md space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3
                id="create-cohort-title"
                className="text-lg font-bold text-[var(--brand-navy)]"
              >
                Create New Cohort
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="text-xs font-bold text-[var(--ink-muted)]"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-semibold text-[var(--brand-navy)]">
                Season *
                <select
                  value={season}
                  onChange={(e) => setSeason(e.target.value as CohortSeason)}
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs"
                >
                  <option value="winter">Winter (Jan–Mar)</option>
                  <option value="spring">Spring (Apr–Jun)</option>
                  <option value="summer">Summer (Jul–Sep)</option>
                  <option value="autumn">Autumn (Oct–Dec)</option>
                </select>
              </label>

              <label className="block text-xs font-semibold text-[var(--brand-navy)]">
                Year *
                <input
                  type="number"
                  min={2024}
                  max={2100}
                  required
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs"
                />
              </label>
            </div>

            <label className="block text-xs font-semibold text-[var(--brand-navy)]">
              Programme
              <select
                value={programmeId}
                onChange={(e) => setProgrammeId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs"
              >
                <option value="">Mixed Cohort (All Programmes)</option>
                {programmes.map((prog) => (
                  <option key={prog.id} value={prog.id}>
                    {prog.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-semibold text-[var(--brand-navy)]">
                Max Capacity (Soft Limit)
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs"
                />
              </label>

              <label className="block text-xs font-semibold text-[var(--brand-navy)]">
                Default Mentor
                <select
                  value={defaultMentorId}
                  onChange={(e) => setDefaultMentorId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs"
                >
                  <option value="">None</option>
                  {mentors.map((mentor) => (
                    <option key={mentor.id} value={mentor.id}>
                      {mentor.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="warm-card p-3 text-xs">
              <p className="font-semibold text-[var(--brand-navy)]">
                Preview: {previewName} ·{" "}
                {selectedProgramme ? selectedProgramme.name : "Mixed Cohort"}
              </p>
              <p className="mt-1 font-mono text-[11px] text-[var(--ink-secondary)]">
                Intake window: {year}-{previewMeta.start} to {year}-
                {previewMeta.end} ({previewMeta.months})
              </p>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="btn-primary px-4 py-2 text-xs font-bold"
              >
                {submitting ? "Creating..." : "Create Cohort"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Bulk Assign Mentor Modal */}
      {assignCohort ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="assign-mentor-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <form
            onSubmit={handleBulkAssignMentor}
            className="surface-card w-full max-w-sm space-y-4"
          >
            <h3
              id="assign-mentor-title"
              className="text-lg font-bold text-[var(--brand-navy)]"
            >
              Assign Default Mentor — {assignCohort.name}
            </h3>
            <p className="text-xs text-[var(--ink-secondary)]">
              Sets the cohort default mentor and updates all non-archived
              enrolments in this cohort.
            </p>
            <label className="block text-xs font-semibold text-[var(--brand-navy)]">
              Mentor *
              <select
                required
                value={assignMentorId}
                onChange={(e) => setAssignMentorId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs"
              >
                {mentors.map((mentor) => (
                  <option key={mentor.id} value={mentor.id}>
                    {mentor.name} ({mentor.email})
                  </option>
                ))}
              </select>
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAssignCohort(null)}
                className="rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !assignMentorId}
                className="btn-primary px-4 py-2 text-xs font-bold"
              >
                {submitting ? "Assigning..." : "Assign Mentor"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}

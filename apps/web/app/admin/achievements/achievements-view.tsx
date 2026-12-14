"use client";

import type {
  AchievementsOverviewResponse,
  StudentSummaryDto,
} from "@incepto/contracts";
import Link from "next/link";
import { useMemo, useState } from "react";

export function AchievementsView({
  initialData,
  students,
}: {
  initialData: AchievementsOverviewResponse;
  students: StudentSummaryDto[];
}) {
  const [filterStudentId, setFilterStudentId] = useState<string>("");

  const filteredAwarded = useMemo(() => {
    if (!filterStudentId) return initialData.awarded;
    return initialData.awarded.filter((a) => a.studentId === filterStudentId);
  }, [initialData.awarded, filterStudentId]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/documents"
            className="rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--brand-navy)]"
          >
            Documents (§11A)
          </Link>
          <Link
            href="/admin/achievements"
            className="rounded-lg bg-[var(--brand-navy)] px-3 py-1.5 text-xs font-bold text-white"
          >
            Achievements (§20C)
          </Link>
          <Link
            href="/admin/scholar-vault"
            className="rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--brand-navy)]"
          >
            Scholar Vault (§20C)
          </Link>
        </div>

        <select
          aria-label="Filter by student"
          value={filterStudentId}
          onChange={(e) => setFilterStudentId(e.target.value)}
          className="rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-1.5 text-xs font-semibold"
        >
          <option value="">All Students</option>
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.fullName} ({s.studentCode})
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-xs font-medium text-sky-950">
        <strong>Read-only in Admin.</strong> Milestone achievement badges are
        auto-awarded by system events (<code>programme_enrolled</code>,{" "}
        <code>session_completed</code>, <code>phase_completed</code>,{" "}
        <code>document_uploaded</code>, <code>goal_set</code>) and cannot be
        manually added or removed.
      </div>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {initialData.achievementTypes.map((badge) => (
          <div key={badge.id} className="surface-card space-y-1">
            <div className="text-2xl">{badge.icon}</div>
            <h2 className="text-sm font-bold text-[var(--brand-navy)]">
              {badge.title}
            </h2>
            <p className="text-xs text-[var(--ink-secondary)]">
              {badge.description}
            </p>
            <p className="pt-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--brand-teal)]">
              Trigger: {badge.triggerEvent}
            </p>
          </div>
        ))}
      </section>

      <section className="surface-card overflow-x-auto">
        <h2 className="mb-3 text-base font-bold text-[var(--brand-navy)]">
          Awarded Milestone Badges
        </h2>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] text-xs uppercase text-[var(--ink-secondary)]">
              <th className="py-2 pr-4">Badge</th>
              <th className="py-2 pr-4">Student</th>
              <th className="py-2 pr-4">Trigger</th>
              <th className="py-2">Awarded At</th>
            </tr>
          </thead>
          <tbody>
            {filteredAwarded.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="py-6 text-center text-xs text-[var(--ink-secondary)]"
                >
                  No achievements awarded yet.
                </td>
              </tr>
            ) : (
              filteredAwarded.map((item) => (
                <tr
                  key={item.id}
                  className="border-b border-[var(--border-subtle)]/60"
                >
                  <td className="py-3 pr-4 font-semibold text-[var(--brand-navy)]">
                    <span className="mr-2">{item.icon}</span>
                    {item.title}
                  </td>
                  <td className="py-3 pr-4 text-xs">
                    {item.studentName} ({item.studentCode})
                  </td>
                  <td className="py-3 pr-4 text-xs font-mono">
                    {item.triggeredBy}
                  </td>
                  <td className="py-3 text-xs">
                    {new Date(item.awardedAt).toLocaleString()}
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

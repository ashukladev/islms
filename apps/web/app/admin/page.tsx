import type { DashboardHomeResponse } from "@incepto/contracts";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { fetchApiServer } from "../../lib/api-server";
import { requirePrincipal } from "../../lib/auth-server";
import { AdminShell } from "./components/admin-shell";

export const metadata: Metadata = { title: "Admin Dashboard" };

export default async function AdminPage() {
  const principal = await requirePrincipal(["admin"]);
  if (!principal.twoFactorEnabled) {
    redirect("/setup-2fa");
  }

  const data = await fetchApiServer<DashboardHomeResponse>("/dashboard/home");

  return (
    <AdminShell
      activeKey="home"
      principalId={principal.id}
      eyebrow="INTERNAL OPERATIONS · /ADMIN"
      title="Dashboard Home"
      badgeText="TOTP 2FA Verified ✓"
    >
      {!data ? (
        <section className="surface-card">
          <p className="text-sm text-[var(--ink-secondary)]">
            Unable to load dashboard metrics. Please ensure the API server is
            running.
          </p>
        </section>
      ) : (
        <div className="space-y-6">
          {/* SLA Action Alerts */}
          {data.slaAlerts.length > 0 ? (
            <section className="space-y-2">
              {data.slaAlerts.map((alert) => (
                <div
                  key={`${alert.kind}-${alert.title}`}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3 text-xs ${
                    alert.severity === "red"
                      ? "border-rose-300 bg-rose-50 text-rose-950"
                      : "border-amber-300 bg-amber-50 text-amber-950"
                  }`}
                >
                  <div>
                    <p className="font-bold">{alert.title}</p>
                    <p>{alert.detail}</p>
                  </div>
                  <Link
                    href={alert.actionUrl}
                    className="rounded border border-current px-3 py-1 font-bold"
                  >
                    Resolve →
                  </Link>
                </div>
              ))}
            </section>
          ) : null}

          {/* Top KPI Strip */}
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <div className="surface-card">
              <p className="text-xs font-semibold text-[var(--ink-secondary)]">
                Total Students
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-[var(--brand-navy)]">
                {data.kpis.totalStudents}
              </p>
            </div>
            <div className="surface-card">
              <p className="text-xs font-semibold text-[var(--ink-secondary)]">
                Active Enrolments
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-[var(--brand-navy)]">
                {data.kpis.activeEnrolments}
              </p>
            </div>
            <div className="surface-card">
              <p className="text-xs font-semibold text-[var(--ink-secondary)]">
                Sessions This Month
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-[var(--brand-navy)]">
                {data.kpis.sessionsThisMonth}
              </p>
            </div>
            <div className="surface-card">
              <p className="text-xs font-semibold text-[var(--ink-secondary)]">
                Pending T1/T2 Reviews
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-amber-700">
                {data.kpis.pendingReviewCount}
              </p>
            </div>
            <div className="surface-card">
              <p className="text-xs font-semibold text-[var(--ink-secondary)]">
                T2 Passed
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-emerald-700">
                {data.kpis.t2PassedCount}
              </p>
            </div>
            <div className="surface-card">
              <p className="text-xs font-semibold text-[var(--ink-secondary)]">
                Overdue Payments
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-rose-700">
                {data.kpis.overduePaymentsCount}
              </p>
            </div>
          </section>

          {/* Active Students + Today's Sessions */}
          <div className="grid gap-5 lg:grid-cols-2">
            <section className="surface-card space-y-3 overflow-x-auto">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[var(--brand-navy)]">
                  Active Students
                </h2>
                <Link
                  href="/admin/students"
                  className="text-xs font-bold text-[var(--brand-teal)] underline"
                >
                  View all →
                </Link>
              </div>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[var(--ink-secondary)]">
                    <th className="py-2 pr-3">Student</th>
                    <th className="py-2 pr-3">Programme</th>
                    <th className="py-2 pr-3">Phase</th>
                    <th className="py-2">Progress</th>
                  </tr>
                </thead>
                <tbody>
                  {data.activeStudents.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="py-4 text-center text-[var(--ink-secondary)]"
                      >
                        No active students yet.
                      </td>
                    </tr>
                  ) : (
                    data.activeStudents.map((s) => (
                      <tr
                        key={s.studentId}
                        className="border-b border-[var(--border-subtle)]/60"
                      >
                        <td className="py-2 pr-3 font-semibold">
                          <Link
                            href={`/admin/students/${s.studentId}`}
                            className="text-[var(--brand-navy)] underline"
                          >
                            {s.fullName}
                          </Link>
                        </td>
                        <td className="py-2 pr-3">{s.programmeName}</td>
                        <td className="py-2 pr-3">
                          {s.currentBlockCode ?? "—"}
                        </td>
                        <td className="py-2 font-bold">{s.progressPercent}%</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </section>

            <section className="surface-card space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[var(--brand-navy)]">
                  Today&apos;s Sessions
                </h2>
                <Link
                  href="/admin/sessions"
                  className="text-xs font-bold text-[var(--brand-teal)] underline"
                >
                  Open Sessions →
                </Link>
              </div>
              {data.todaySessions.length === 0 ? (
                <p className="text-xs text-[var(--ink-secondary)]">
                  No sessions scheduled for today.
                </p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {data.todaySessions.map((sess) => (
                    <li
                      key={sess.id}
                      className="flex items-center justify-between rounded border border-[var(--border-subtle)] px-3 py-2"
                    >
                      <div>
                        <span className="font-bold text-[var(--brand-navy)]">
                          {sess.sessionLabel} · {sess.studentName}
                        </span>
                        <p className="text-[var(--ink-secondary)]">
                          {new Date(sess.scheduledAt).toLocaleTimeString()}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 font-bold ${
                          sess.hasMeetUrl
                            ? "bg-emerald-100 text-emerald-900"
                            : "bg-rose-100 text-rose-900"
                        }`}
                      >
                        {sess.hasMeetUrl ? "Meet Ready" : "Missing Meet"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* By Programme, Application Pipeline, Revisits, Activity */}
          <div className="grid gap-5 lg:grid-cols-2">
            <section className="surface-card space-y-3">
              <h2 className="text-base font-bold text-[var(--brand-navy)]">
                Active Enrolments by Programme
              </h2>
              {data.byProgramme.length === 0 ? (
                <p className="text-xs text-[var(--ink-secondary)]">
                  No active enrolments yet.
                </p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {data.byProgramme.map((p) => (
                    <li
                      key={p.programmeName}
                      className="flex items-center justify-between rounded border px-3 py-2"
                    >
                      <span className="font-semibold text-[var(--brand-navy)]">
                        {p.programmeName}
                      </span>
                      <span className="font-bold">{p.activeCount} active</span>
                    </li>
                  ))}
                </ul>
              )}

              <h3 className="pt-2 text-sm font-bold text-[var(--brand-navy)]">
                Application Pipeline
              </h3>
              <div className="flex flex-wrap gap-2 text-xs">
                {data.pipelineCounts.length === 0 ? (
                  <span className="text-[var(--ink-secondary)]">
                    No applications yet.
                  </span>
                ) : (
                  data.pipelineCounts.map((c) => (
                    <span
                      key={c.status}
                      className="rounded-full bg-[var(--brand-surface)] px-3 py-1 font-bold text-[var(--brand-navy)]"
                    >
                      {c.status}: {c.count}
                    </span>
                  ))
                )}
              </div>
            </section>

            <section className="surface-card space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[var(--brand-navy)]">
                  Recent Audit Activity & Phase Revisits
                </h2>
                <Link
                  href="/admin/audit-trail"
                  className="text-xs font-bold text-[var(--brand-teal)] underline"
                >
                  Full Audit Trail →
                </Link>
              </div>
              <ul className="space-y-1.5 text-xs">
                {data.recentActivity.length === 0 ? (
                  <li className="text-[var(--ink-secondary)]">
                    No audit activity yet.
                  </li>
                ) : (
                  data.recentActivity.map((ev) => (
                    <li
                      key={ev.id}
                      className="rounded border border-[var(--border-subtle)] px-3 py-1.5"
                    >
                      <span className="font-bold">{ev.action}</span> ·{" "}
                      {ev.actorName ?? "System"} ·{" "}
                      <span className="text-[var(--ink-secondary)]">
                        {new Date(ev.createdAt).toLocaleString()}
                      </span>
                    </li>
                  ))
                )}
              </ul>
            </section>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

import type { MentorWorkloadResponse } from "@incepto/contracts";
import type { Metadata } from "next";
import Link from "next/link";
import { fetchApiServer } from "../../../lib/api-server";
import { requirePrincipal } from "../../../lib/auth-server";
import { BrandHeader } from "../../components/brand-header";
import { LogoutButton } from "../../components/logout-button";

export const metadata: Metadata = { title: "Mentor Workspace" };

export default async function MentorPage() {
  await requirePrincipal(["mentor"]);
  const workload =
    await fetchApiServer<MentorWorkloadResponse>("/sessions/workload");
  const self = workload?.self ?? null;

  return (
    <>
      <BrandHeader />
      <main className="workspace-main space-y-6">
        <section className="workspace-header">
          <div>
            <p className="eyebrow">Mentor workspace · §20E</p>
            <h1>{self?.mentorName ?? "Your Mentoring Workload"}</h1>
          </div>
          <LogoutButton />
        </section>

        <section className="grid gap-4 sm:grid-cols-4">
          <div className="surface-card">
            <p className="text-xs font-bold uppercase text-[var(--ink-secondary)]">
              PhD Scholars
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[var(--brand-navy)]">
              {self?.phdStudents ?? 0}
            </p>
          </div>
          <div className="surface-card">
            <p className="text-xs font-bold uppercase text-[var(--ink-secondary)]">
              DBA Scholars
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[var(--brand-navy)]">
              {self?.dbaStudents ?? 0}
            </p>
          </div>
          <div className="surface-card">
            <p className="text-xs font-bold uppercase text-[var(--ink-secondary)]">
              Sessions This Week
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[var(--brand-navy)]">
              {self?.sessionsThisWeek ?? 0}
            </p>
          </div>
          <div className="surface-card">
            <p className="text-xs font-bold uppercase text-amber-800">
              Notes Pending
            </p>
            <p className="mt-1 text-2xl font-extrabold text-amber-900">
              {self?.notesPending ?? 0}
            </p>
          </div>
        </section>

        <section className="surface-card space-y-4">
          <h2 className="text-base font-bold text-[var(--brand-navy)]">
            Your Upcoming Sessions (Next 7 Days)
          </h2>
          {!self || self.upcomingSessions.length === 0 ? (
            <p className="text-sm text-[var(--ink-secondary)]">
              No upcoming sessions scheduled for you in the next 7 days.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {self.upcomingSessions.map((session) => (
                <div
                  key={session.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                >
                  <div>
                    <span className="font-mono text-xs font-bold text-[var(--brand-navy)]">
                      {session.sessionLabel}
                    </span>{" "}
                    · <strong>{session.studentName}</strong> (
                    {session.sessionType})
                    <div className="text-xs text-[var(--ink-secondary)]">
                      {new Date(session.scheduledAt).toLocaleString("en-IN")} ·{" "}
                      {session.blockCode}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {session.joinState === "active" && session.meetUrl && (
                      <a
                        href={session.meetUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Join Meet
                      </a>
                    )}
                    <Link
                      href={`/admin/sessions/${session.id}/notes`}
                      className="rounded-md border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold"
                    >
                      Dual Notes
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  );
}

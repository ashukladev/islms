import type { MentorWorkloadResponse } from "@incepto/contracts";
import Link from "next/link";

export function MentorsView({
  workload,
}: {
  workload: MentorWorkloadResponse;
}) {
  const self = workload.self;

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section className="surface-card space-y-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--brand-gold)]">
            YOUR WORKLOAD
          </p>
          <h2 className="text-lg font-bold text-[var(--brand-navy)]">
            {self?.mentorName ?? "Logged-in Staff"}
          </h2>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-lg bg-slate-50 p-3">
            <div className="text-xl font-extrabold text-[var(--brand-navy)]">
              {self?.totalStudents ?? 0}
            </div>
            <div className="text-[11px] font-semibold text-[var(--ink-secondary)]">
              Active Students
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <div className="text-xl font-extrabold text-[var(--brand-navy)]">
              {self?.sessionsThisWeek ?? 0}
            </div>
            <div className="text-[11px] font-semibold text-[var(--ink-secondary)]">
              This Week
            </div>
          </div>
          <div className="rounded-lg bg-amber-50 p-3">
            <div className="text-xl font-extrabold text-amber-900">
              {self?.notesPending ?? 0}
            </div>
            <div className="text-[11px] font-semibold text-amber-800">
              Notes Pending
            </div>
          </div>
        </div>

        <div className="space-y-2 pt-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
            Your Upcoming Sessions (Next 7 Days)
          </h3>
          {!self || self.upcomingSessions.length === 0 ? (
            <p className="text-xs text-[var(--ink-secondary)]">
              No upcoming sessions in the next 7 days.
            </p>
          ) : (
            <ul className="space-y-2">
              {self.upcomingSessions.map((session) => (
                <li
                  key={session.id}
                  className="flex items-center justify-between rounded-md border border-[var(--border-subtle)] px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-semibold">{session.studentName}</span>{" "}
                    · {session.sessionLabel}
                    <div className="text-[11px] text-[var(--ink-secondary)]">
                      {new Date(session.scheduledAt).toLocaleString("en-IN")}
                    </div>
                  </div>
                  <Link
                    href={`/admin/sessions/${session.id}/notes`}
                    className="font-semibold text-[var(--brand-navy)] hover:underline"
                  >
                    Notes
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="surface-card lg:col-span-2 overflow-x-auto p-0">
        <div className="border-b border-[var(--border-subtle)] px-5 py-4">
          <h2 className="text-base font-bold text-[var(--brand-navy)]">
            All Mentor Load Overview
          </h2>
        </div>
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] bg-slate-50 text-xs font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
              <th className="px-4 py-3">Mentor</th>
              <th className="px-4 py-3">PhD</th>
              <th className="px-4 py-3">DBA</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">This Week</th>
              <th className="px-4 py-3">Notes Due</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {workload.allMentors.map((mentor) => {
              const isYou = self?.mentorId === mentor.mentorId;
              return (
                <tr key={mentor.mentorId} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-semibold text-[var(--ink-primary)]">
                    {mentor.mentorName}
                    {isYou && (
                      <span className="ml-2 rounded-full bg-[var(--gold-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--brand-navy)]">
                        YOU
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">{mentor.phdStudents}</td>
                  <td className="px-4 py-3">{mentor.dbaStudents}</td>
                  <td className="px-4 py-3 font-bold">
                    {mentor.totalStudents}
                  </td>
                  <td className="px-4 py-3">
                    {mentor.sessionsThisWeek} sessions
                  </td>
                  <td className="px-4 py-3">
                    {mentor.notesPending > 0 ? (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                        {mentor.notesPending}
                      </span>
                    ) : (
                      "0"
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}

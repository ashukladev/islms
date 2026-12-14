"use client";

import type {
  CalendarColourKey,
  CalendarMonthResponse,
  CalendarSessionDto,
  MentorOptionDto,
  ProgrammeDto,
} from "@incepto/contracts";
import Link from "next/link";
import { useMemo, useState } from "react";

export const CAL_COLOUR_MAP: Record<CalendarColourKey, string> = {
  navy: "bg-[var(--brand-navy)] text-white",
  blue: "bg-sky-100 text-sky-950 border border-sky-200",
  yellow: "bg-amber-100 text-amber-950 border border-amber-200",
  green: "bg-emerald-100 text-emerald-950 border border-emerald-200",
  purple: "bg-purple-100 text-purple-950 border border-purple-200",
  slate: "bg-slate-100 text-slate-800 border border-slate-200",
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function CalendarView({
  initialData,
  programmes,
  mentors,
}: {
  initialData: CalendarMonthResponse;
  programmes: ProgrammeDto[];
  mentors: MentorOptionDto[];
}) {
  const [data, setData] = useState<CalendarMonthResponse>(initialData);
  const [mentorId, setMentorId] = useState("");
  const [programmeId, setProgrammeId] = useState("");
  const [selectedSession, setSelectedSession] =
    useState<CalendarSessionDto | null>(null);
  const [loading, setLoading] = useState(false);

  async function loadMonth(
    nextYear: number,
    nextMonth: number,
    nextMentor = mentorId,
    nextProgramme = programmeId,
  ) {
    setLoading(true);
    const params = new URLSearchParams({
      year: String(nextYear),
      month: String(nextMonth),
    });
    if (nextMentor) params.set("mentorId", nextMentor);
    if (nextProgramme) params.set("programmeId", nextProgramme);

    const res = await fetch(`/api/app/sessions/calendar?${params.toString()}`, {
      credentials: "include",
    });
    setLoading(false);
    if (res.ok) {
      setData((await res.json()) as CalendarMonthResponse);
    }
  }

  function shiftMonth(delta: number) {
    const d = new Date(Date.UTC(data.year, data.month - 1 + delta, 1));
    void loadMonth(d.getUTCFullYear(), d.getUTCMonth() + 1);
  }

  const days = useMemo(() => {
    const first = new Date(Date.UTC(data.year, data.month - 1, 1));
    const daysInMonth = new Date(
      Date.UTC(data.year, data.month, 0),
    ).getUTCDate();
    const startWeekday = (first.getUTCDay() + 6) % 7; // Mon = 0 .. Sun = 6

    const cells: Array<{
      key: string;
      day: number | null;
      items: CalendarSessionDto[];
    }> = [];
    for (let i = 0; i < startWeekday; i += 1) {
      cells.push({
        key: `pad-${data.year}-${data.month}-${i}`,
        day: null,
        items: [],
      });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const datePrefix = `${data.year}-${String(data.month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const dayItems = data.items.filter(
        (item) => item.scheduledAt.slice(0, 10) === datePrefix,
      );
      cells.push({ key: `day-${datePrefix}`, day, items: dayItems });
    }
    return cells;
  }, [data]);

  const monthLabel = new Date(
    Date.UTC(data.year, data.month - 1, 1),
  ).toLocaleString("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  return (
    <div className="space-y-5">
      <section className="surface-card flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            className="rounded-md border border-[var(--border-subtle)] bg-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-50"
          >
            ← Prev
          </button>
          <h2 className="min-w-[160px] text-center text-base font-bold text-[var(--brand-navy)]">
            {monthLabel}
          </h2>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            className="rounded-md border border-[var(--border-subtle)] bg-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-50"
          >
            Next →
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter by mentor"
            className="rounded-md border border-[var(--border-subtle)] bg-white px-3 py-1.5 text-xs"
            value={mentorId}
            onChange={(e) => {
              const val = e.target.value;
              setMentorId(val);
              void loadMonth(data.year, data.month, val, programmeId);
            }}
          >
            <option value="">All Mentors</option>
            {mentors.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by programme"
            className="rounded-md border border-[var(--border-subtle)] bg-white px-3 py-1.5 text-xs"
            value={programmeId}
            onChange={(e) => {
              const val = e.target.value;
              setProgrammeId(val);
              void loadMonth(data.year, data.month, mentorId, val);
            }}
          >
            <option value="">All Programmes</option>
            {programmes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </section>

      <section className="surface-card p-0 overflow-hidden">
        <div className="grid grid-cols-7 border-b border-[var(--border-subtle)] bg-slate-50 text-center text-xs font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
          {WEEKDAYS.map((day) => (
            <div key={day} className="py-2.5">
              {day}
            </div>
          ))}
        </div>

        <div
          className={`grid grid-cols-7 divide-x divide-y divide-[var(--border-subtle)] ${
            loading ? "opacity-60" : ""
          }`}
        >
          {days.map((cell) => (
            <div
              key={cell.key}
              className={`min-h-[112px] p-2 ${
                cell.day === null ? "bg-slate-50/70" : "bg-white"
              }`}
            >
              {cell.day !== null && (
                <>
                  <div className="mb-1.5 text-xs font-bold text-[var(--ink-secondary)]">
                    {cell.day}
                  </div>
                  <div className="space-y-1">
                    {cell.items.map((session) => (
                      <button
                        key={session.id}
                        type="button"
                        onClick={() => setSelectedSession(session)}
                        className={`block w-full truncate rounded px-2 py-1 text-left text-[11px] font-semibold ${CAL_COLOUR_MAP[session.colourKey]}`}
                      >
                        {session.sessionLabel} · {session.studentName}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </section>

      {selectedSession && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Session Detail"
        >
          <div className="w-full max-w-md space-y-4 rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
                  {selectedSession.programmeName} · {selectedSession.blockCode}
                </p>
                <h3 className="text-lg font-bold text-[var(--brand-navy)]">
                  {selectedSession.sessionLabel} · {selectedSession.studentName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSession(null)}
                className="rounded px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <div className="space-y-1.5 text-sm">
              <p>
                <strong>Type:</strong> {selectedSession.sessionType}
              </p>
              <p>
                <strong>Scheduled:</strong>{" "}
                {new Date(selectedSession.scheduledAt).toLocaleString("en-IN")}{" "}
                ({selectedSession.durationMins} mins)
              </p>
              <p>
                <strong>Mentor:</strong>{" "}
                {selectedSession.mentorName ?? "Unassigned"}
              </p>
              <p>
                <strong>Status:</strong> {selectedSession.status}
              </p>
              <p>
                <strong>Meet Link:</strong>{" "}
                {selectedSession.meetUrl ? (
                  <a
                    href={selectedSession.meetUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[var(--brand-navy)] underline"
                  >
                    {selectedSession.meetUrl}
                  </a>
                ) : (
                  <span className="text-amber-700">Not added yet</span>
                )}
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Link
                href={`/admin/sessions/${selectedSession.id}/notes`}
                className="btn-primary text-xs"
              >
                Open Dual Notes
              </Link>
              <button
                type="button"
                onClick={() => setSelectedSession(null)}
                className="rounded-md border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

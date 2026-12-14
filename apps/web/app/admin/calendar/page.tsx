import type {
  CalendarMonthResponse,
  CohortsListResponse,
  ProgrammesListResponse,
} from "@incepto/contracts";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { fetchApiServer } from "../../../lib/api-server";
import { requirePrincipal } from "../../../lib/auth-server";
import { AdminShell } from "../components/admin-shell";
import { CalendarView } from "./calendar-view";

export const metadata: Metadata = {
  title: "Session Calendar · Admin",
};

export default async function AdminCalendarPage() {
  const principal = await requirePrincipal(["admin"]);
  if (!principal.twoFactorEnabled) {
    redirect("/setup-2fa");
  }

  const now = new Date();
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth() + 1;

  const [calendarData, programmesData, cohortsData] = await Promise.all([
    fetchApiServer<CalendarMonthResponse>(
      `/sessions/calendar?year=${year}&month=${month}`,
    ),
    fetchApiServer<ProgrammesListResponse>("/programmes"),
    fetchApiServer<CohortsListResponse>("/cohorts"),
  ]);

  return (
    <AdminShell
      activeKey="calendar"
      principalId={principal.id}
      eyebrow="CALENDAR · /ADMIN/CALENDAR"
      title="Mentoring Calendar"
    >
      {calendarData ? (
        <CalendarView
          initialData={calendarData}
          programmes={programmesData?.programmes ?? []}
          mentors={cohortsData?.mentors ?? []}
        />
      ) : (
        <section className="surface-card">
          <p className="text-sm text-[var(--ink-secondary)]">
            Unable to load calendar. Please ensure the API server is running.
          </p>
        </section>
      )}
    </AdminShell>
  );
}

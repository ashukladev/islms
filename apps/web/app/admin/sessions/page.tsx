import type {
  CohortsListResponse,
  ProgrammesListResponse,
  SessionsListResponse,
  StudentsListResponse,
} from "@incepto/contracts";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { fetchApiServer } from "../../../lib/api-server";
import { requirePrincipal } from "../../../lib/auth-server";
import { AdminShell } from "../components/admin-shell";
import { SessionsView } from "./sessions-view";

export const metadata: Metadata = {
  title: "Session Management · Admin",
};

export default async function AdminSessionsPage() {
  const principal = await requirePrincipal(["admin"]);
  if (!principal.twoFactorEnabled) {
    redirect("/setup-2fa");
  }

  const [sessionsData, studentsData, programmesData, cohortsData] =
    await Promise.all([
      fetchApiServer<SessionsListResponse>("/sessions"),
      fetchApiServer<StudentsListResponse>("/students"),
      fetchApiServer<ProgrammesListResponse>("/programmes"),
      fetchApiServer<CohortsListResponse>("/cohorts"),
    ]);

  return (
    <AdminShell
      activeKey="sessions"
      principalId={principal.id}
      eyebrow="SESSION MANAGEMENT · /ADMIN/SESSIONS · §10A"
      title="Sessions & Google Meet"
    >
      {sessionsData ? (
        <SessionsView
          initialSessions={sessionsData.items}
          students={studentsData?.students ?? []}
          programmes={programmesData?.programmes ?? []}
          mentors={cohortsData?.mentors ?? []}
        />
      ) : (
        <section className="surface-card">
          <p className="text-sm text-[var(--ink-secondary)]">
            Unable to load sessions. Please ensure the API server is running.
          </p>
        </section>
      )}
    </AdminShell>
  );
}

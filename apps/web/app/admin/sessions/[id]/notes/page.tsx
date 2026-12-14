import type { SessionNotesDto, SessionSummaryDto } from "@incepto/contracts";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { fetchApiServer } from "../../../../../lib/api-server";
import { requirePrincipal } from "../../../../../lib/auth-server";
import { AdminShell } from "../../../components/admin-shell";
import { SessionNotesView } from "./session-notes-view";

export const metadata: Metadata = {
  title: "Dual Mentor Notes · Admin",
};

export default async function AdminSessionNotesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const principal = await requirePrincipal(["admin", "mentor"]);
  if (principal.role === "admin" && !principal.twoFactorEnabled) {
    redirect("/setup-2fa");
  }

  const { id } = await params;
  const [session, notes] = await Promise.all([
    fetchApiServer<SessionSummaryDto>(`/sessions/${id}`),
    fetchApiServer<SessionNotesDto | null>(`/sessions/${id}/notes`),
  ]);

  return (
    <AdminShell
      activeKey="sessions"
      principalId={principal.id}
      eyebrow={`DUAL MENTOR NOTES · ${session?.sessionLabel ?? "SESSION"} · §10B`}
      title={
        session
          ? `${session.studentName} · ${session.sessionLabel} Notes`
          : "Session Notes"
      }
    >
      {session ? (
        <SessionNotesView session={session} initialNotes={notes} />
      ) : (
        <section className="surface-card">
          <p className="text-sm text-[var(--ink-secondary)]">
            Session not found or you do not have access.
          </p>
        </section>
      )}
    </AdminShell>
  );
}

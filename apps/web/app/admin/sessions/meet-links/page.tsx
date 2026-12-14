import type { SessionsListResponse } from "@incepto/contracts";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { fetchApiServer } from "../../../../lib/api-server";
import { requirePrincipal } from "../../../../lib/auth-server";
import { AdminShell } from "../../components/admin-shell";
import { MeetLinksView } from "./meet-links-view";

export const metadata: Metadata = {
  title: "Missing Meet Links · Admin",
};

export default async function AdminMeetLinksPage() {
  const principal = await requirePrincipal(["admin"]);
  if (!principal.twoFactorEnabled) {
    redirect("/setup-2fa");
  }

  const data = await fetchApiServer<SessionsListResponse>(
    "/sessions?missingMeetOnly=true",
  );

  return (
    <AdminShell
      activeKey="sessions"
      principalId={principal.id}
      eyebrow="GOOGLE MEET QUEUE · /ADMIN/SESSIONS/MEET-LINKS · §10C"
      title="Missing Google Meet Links"
    >
      {data ? (
        <MeetLinksView initialSessions={data.items} />
      ) : (
        <section className="surface-card">
          <p className="text-sm text-[var(--ink-secondary)]">
            Unable to load missing Meet links queue.
          </p>
        </section>
      )}
    </AdminShell>
  );
}

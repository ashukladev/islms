import type { MentorWorkloadResponse } from "@incepto/contracts";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { fetchApiServer } from "../../../lib/api-server";
import { requirePrincipal } from "../../../lib/auth-server";
import { AdminShell } from "../components/admin-shell";
import { MentorsView } from "./mentors-view";

export const metadata: Metadata = {
  title: "Mentor Workload · Admin",
};

export default async function AdminMentorsPage() {
  const principal = await requirePrincipal(["admin"]);
  if (!principal.twoFactorEnabled) {
    redirect("/setup-2fa");
  }

  const workload =
    await fetchApiServer<MentorWorkloadResponse>("/sessions/workload");

  return (
    <AdminShell
      activeKey="mentors"
      principalId={principal.id}
      eyebrow="MENTOR WORKLOAD · /ADMIN/MENTORS · §20E"
      title="Mentor Workload Overview"
    >
      {workload ? (
        <MentorsView workload={workload} />
      ) : (
        <section className="surface-card">
          <p className="text-sm text-[var(--ink-secondary)]">
            Unable to load mentor workload. Please ensure the API server is
            running.
          </p>
        </section>
      )}
    </AdminShell>
  );
}

import type {
  CohortsListResponse,
  ProgrammesListResponse,
} from "@incepto/contracts";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { fetchApiServer } from "../../../lib/api-server";
import { requirePrincipal } from "../../../lib/auth-server";
import { AdminShell } from "../components/admin-shell";
import { CohortsView } from "./cohorts-view";

export const metadata: Metadata = {
  title: "Cohort Management · Admin",
};

export default async function AdminCohortsPage() {
  const principal = await requirePrincipal(["admin"]);
  if (!principal.twoFactorEnabled) {
    redirect("/setup-2fa");
  }

  const [cohortsData, programmesData] = await Promise.all([
    fetchApiServer<CohortsListResponse>("/cohorts"),
    fetchApiServer<ProgrammesListResponse>("/programmes"),
  ]);

  return (
    <AdminShell
      activeKey="cohorts"
      principalId={principal.id}
      eyebrow="COHORT OPERATIONS · /ADMIN/COHORTS"
      title="Cohort Management"
    >
      {cohortsData ? (
        <CohortsView
          initialCohorts={cohortsData.cohorts}
          mentors={cohortsData.mentors}
          programmes={programmesData?.programmes ?? []}
        />
      ) : (
        <section className="surface-card">
          <p className="text-sm text-[var(--ink-secondary)]">
            Unable to load cohorts. Please ensure the API server is running.
          </p>
        </section>
      )}
    </AdminShell>
  );
}

import type {
  ApplicationsListResponse,
  CohortsListResponse,
  ProgrammesListResponse,
} from "@incepto/contracts";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { fetchApiServer } from "../../../lib/api-server";
import { requirePrincipal } from "../../../lib/auth-server";
import { AdminShell } from "../components/admin-shell";
import { ApplicationsView } from "./applications-view";

export const metadata: Metadata = {
  title: "Admissions Pipeline · Admin",
};

export default async function AdminApplicationsPage() {
  const principal = await requirePrincipal(["admin"]);
  if (!principal.twoFactorEnabled) {
    redirect("/setup-2fa");
  }

  const [appsData, programmesData, cohortsData] = await Promise.all([
    fetchApiServer<ApplicationsListResponse>("/applications"),
    fetchApiServer<ProgrammesListResponse>("/programmes"),
    fetchApiServer<CohortsListResponse>("/cohorts"),
  ]);

  return (
    <AdminShell
      activeKey="applications"
      principalId={principal.id}
      eyebrow="ADMISSIONS PIPELINE · /ADMIN/APPLICATIONS"
      title="Applications & Admissions (§20G)"
    >
      {appsData ? (
        <ApplicationsView
          initialApplications={appsData.applications}
          programmes={programmesData?.programmes ?? []}
          cohorts={cohortsData?.cohorts ?? []}
          mentors={cohortsData?.mentors ?? []}
        />
      ) : (
        <section className="surface-card">
          <p className="text-sm text-[var(--ink-secondary)]">
            Unable to load applications. Please ensure the API server is
            running.
          </p>
        </section>
      )}
    </AdminShell>
  );
}

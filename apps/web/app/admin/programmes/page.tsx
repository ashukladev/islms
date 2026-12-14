import type { ProgrammesListResponse } from "@incepto/contracts";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { fetchApiServer } from "../../../lib/api-server";
import { requirePrincipal } from "../../../lib/auth-server";
import { AdminShell } from "../components/admin-shell";
import { ProgrammesView } from "./programmes-view";

export const metadata: Metadata = {
  title: "Programmes & Phases · Admin",
};

export default async function AdminProgrammesPage() {
  const principal = await requirePrincipal(["admin"]);
  if (!principal.twoFactorEnabled) {
    redirect("/setup-2fa");
  }

  const data = await fetchApiServer<ProgrammesListResponse>("/programmes");

  return (
    <AdminShell
      activeKey="programmes"
      principalId={principal.id}
      eyebrow="ACADEMIC CATALOGUE · /ADMIN/PROGRAMMES"
      title="Programmes, PhD Phases & DBA Blocks"
    >
      {data ? (
        <ProgrammesView programmes={data.programmes} />
      ) : (
        <section className="surface-card">
          <p className="text-sm text-[var(--ink-secondary)]">
            Unable to load programmes catalogue. Please ensure the API server is
            running.
          </p>
        </section>
      )}
    </AdminShell>
  );
}

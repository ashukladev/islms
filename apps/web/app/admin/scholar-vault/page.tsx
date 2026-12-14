import type {
  DocumentsListResponse,
  ScholarVaultListResponse,
  StudentsListResponse,
} from "@incepto/contracts";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { fetchApiServer } from "../../../lib/api-server";
import { requirePrincipal } from "../../../lib/auth-server";
import { AdminShell } from "../components/admin-shell";
import { ScholarVaultView } from "./scholar-vault-view";

export const metadata: Metadata = {
  title: "Scholar Vault · Admin",
};

export default async function AdminScholarVaultPage() {
  const principal = await requirePrincipal(["admin", "mentor"]);
  if (principal.role === "admin" && !principal.twoFactorEnabled) {
    redirect("/setup-2fa");
  }

  const [vaultData, studentsData, docsData] = await Promise.all([
    fetchApiServer<ScholarVaultListResponse>("/scholar-vault"),
    fetchApiServer<StudentsListResponse>("/students"),
    fetchApiServer<DocumentsListResponse>("/documents"),
  ]);

  return (
    <AdminShell
      activeKey="scholar-vault"
      principalId={principal.id}
      eyebrow="PERSISTENT OUTPUTS · /ADMIN/SCHOLAR-VAULT · §20C"
      title="Scholar Vault"
    >
      {vaultData ? (
        <ScholarVaultView
          initialItems={vaultData.items}
          students={studentsData?.students ?? []}
          documents={docsData?.documents ?? []}
        />
      ) : (
        <section className="surface-card">
          <p className="text-sm text-[var(--ink-secondary)]">
            Unable to load Scholar Vault.
          </p>
        </section>
      )}
    </AdminShell>
  );
}

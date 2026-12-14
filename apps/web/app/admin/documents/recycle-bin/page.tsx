import type { DocumentsListResponse } from "@incepto/contracts";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { fetchApiServer } from "../../../../lib/api-server";
import { requirePrincipal } from "../../../../lib/auth-server";
import { AdminShell } from "../../components/admin-shell";
import { RecycleBinView } from "./recycle-bin-view";

export const metadata: Metadata = {
  title: "Document Recycle Bin · Admin",
};

export default async function AdminRecycleBinPage() {
  const principal = await requirePrincipal(["admin"]);
  if (!principal.twoFactorEnabled) {
    redirect("/setup-2fa");
  }

  const binData = await fetchApiServer<DocumentsListResponse>(
    "/documents/recycle-bin",
  );

  return (
    <AdminShell
      activeKey="documents"
      principalId={principal.id}
      eyebrow="RECYCLE BIN · /ADMIN/DOCUMENTS/RECYCLE-BIN · §11B"
      title="Document Recycle Bin"
    >
      {binData ? (
        <RecycleBinView initialDocuments={binData.documents} />
      ) : (
        <section className="surface-card">
          <p className="text-sm text-[var(--ink-secondary)]">
            Unable to load Recycle Bin.
          </p>
        </section>
      )}
    </AdminShell>
  );
}

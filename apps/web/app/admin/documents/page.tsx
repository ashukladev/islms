import type {
  DocumentsListResponse,
  StudentsListResponse,
} from "@incepto/contracts";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { fetchApiServer } from "../../../lib/api-server";
import { requirePrincipal } from "../../../lib/auth-server";
import { AdminShell } from "../components/admin-shell";
import { DocumentsView } from "./documents-view";

export const metadata: Metadata = {
  title: "Documents · Admin",
};

export default async function AdminDocumentsPage() {
  const principal = await requirePrincipal(["admin", "mentor"]);
  if (principal.role === "admin" && !principal.twoFactorEnabled) {
    redirect("/setup-2fa");
  }

  const [docsData, studentsData] = await Promise.all([
    fetchApiServer<DocumentsListResponse>("/documents"),
    fetchApiServer<StudentsListResponse>("/students"),
  ]);

  return (
    <AdminShell
      activeKey="documents"
      principalId={principal.id}
      eyebrow="DOCUMENT PIPELINE · /ADMIN/DOCUMENTS · §11A"
      title="Documents & Student Materials"
    >
      {docsData ? (
        <DocumentsView
          initialDocuments={docsData.documents}
          students={studentsData?.students ?? []}
          isAdmin={principal.role === "admin"}
        />
      ) : (
        <section className="surface-card">
          <p className="text-sm text-[var(--ink-secondary)]">
            Unable to load documents. Please ensure the API server is running.
          </p>
        </section>
      )}
    </AdminShell>
  );
}

import type {
  AssessmentsListResponse,
  StudentsListResponse,
} from "@incepto/contracts";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { fetchApiServer } from "../../../lib/api-server";
import { requirePrincipal } from "../../../lib/auth-server";
import { AdminShell } from "../components/admin-shell";
import { AssessmentsView } from "./assessments-view";

export const metadata: Metadata = {
  title: "Assessments · Admin",
};

export default async function AdminAssessmentsPage() {
  const principal = await requirePrincipal(["admin", "mentor"]);
  if (principal.role === "admin" && !principal.twoFactorEnabled) {
    redirect("/setup-2fa");
  }

  const [assessmentsData, studentsData] = await Promise.all([
    fetchApiServer<AssessmentsListResponse>("/assessments"),
    fetchApiServer<StudentsListResponse>("/students"),
  ]);

  return (
    <AdminShell
      activeKey="assessments"
      principalId={principal.id}
      eyebrow="THRESHOLD 1 & 2 · /ADMIN/ASSESSMENTS"
      title="Assessments & Review Queues"
    >
      {assessmentsData ? (
        <AssessmentsView
          initialData={assessmentsData}
          students={studentsData?.students ?? []}
          isAdmin={principal.role === "admin"}
        />
      ) : (
        <section className="surface-card">
          <p className="text-sm text-[var(--ink-secondary)]">
            Unable to load assessments.
          </p>
        </section>
      )}
    </AdminShell>
  );
}

import type {
  CohortsListResponse,
  ProgrammesListResponse,
  StudentDetailResponse,
} from "@incepto/contracts";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { fetchApiServer } from "../../../../lib/api-server";
import { requirePrincipal } from "../../../../lib/auth-server";
import { AdminShell } from "../../components/admin-shell";
import { StudentDetailView } from "./student-detail-view";

export const metadata: Metadata = {
  title: "Student Detail · Admin",
};

export default async function AdminStudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const principal = await requirePrincipal(["admin", "mentor"]);
  if (principal.role === "admin" && !principal.twoFactorEnabled) {
    redirect("/setup-2fa");
  }

  const { id } = await params;
  const [detailData, programmesData, cohortsData] = await Promise.all([
    fetchApiServer<StudentDetailResponse>(`/students/${id}`),
    fetchApiServer<ProgrammesListResponse>("/programmes"),
    fetchApiServer<CohortsListResponse>("/cohorts"),
  ]);

  return (
    <AdminShell
      activeKey="students"
      principalId={principal.id}
      eyebrow="STUDENT DETAIL · §11C / §30B"
      title={
        detailData
          ? `${detailData.student.fullName} (${detailData.student.studentCode})`
          : "Student Detail"
      }
    >
      {detailData ? (
        <StudentDetailView
          initialDetail={detailData}
          programmes={programmesData?.programmes ?? []}
          cohorts={cohortsData?.cohorts ?? []}
          mentors={cohortsData?.mentors ?? []}
          isAdmin={principal.role === "admin"}
        />
      ) : (
        <section className="surface-card">
          <p className="text-sm text-[var(--ink-secondary)]">
            Student not found or inaccessible.
          </p>
        </section>
      )}
    </AdminShell>
  );
}

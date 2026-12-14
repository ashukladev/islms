import type {
  CohortsListResponse,
  ProgrammesListResponse,
  StudentsListResponse,
} from "@incepto/contracts";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { fetchApiServer } from "../../../lib/api-server";
import { requirePrincipal } from "../../../lib/auth-server";
import { AdminShell } from "../components/admin-shell";
import { StudentsView } from "./students-view";

export const metadata: Metadata = {
  title: "Students & Enrolment · Admin",
};

export default async function AdminStudentsPage() {
  const principal = await requirePrincipal(["admin"]);
  if (!principal.twoFactorEnabled) {
    redirect("/setup-2fa");
  }

  const [studentsData, programmesData, cohortsData] = await Promise.all([
    fetchApiServer<StudentsListResponse>("/students"),
    fetchApiServer<ProgrammesListResponse>("/programmes"),
    fetchApiServer<CohortsListResponse>("/cohorts"),
  ]);

  return (
    <AdminShell
      activeKey="students"
      principalId={principal.id}
      eyebrow="STUDENT OPERATIONS · /ADMIN/STUDENTS"
      title="Students & Enrolment (§30A)"
    >
      {studentsData ? (
        <StudentsView
          initialStudents={studentsData.students}
          programmes={programmesData?.programmes ?? []}
          cohorts={cohortsData?.cohorts ?? []}
          mentors={cohortsData?.mentors ?? []}
        />
      ) : (
        <section className="surface-card">
          <p className="text-sm text-[var(--ink-secondary)]">
            Unable to load students. Please ensure the API server is running.
          </p>
        </section>
      )}
    </AdminShell>
  );
}

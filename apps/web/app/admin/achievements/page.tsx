import type {
  AchievementsOverviewResponse,
  StudentsListResponse,
} from "@incepto/contracts";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { fetchApiServer } from "../../../lib/api-server";
import { requirePrincipal } from "../../../lib/auth-server";
import { AdminShell } from "../components/admin-shell";
import { AchievementsView } from "./achievements-view";

export const metadata: Metadata = {
  title: "Achievements · Admin",
};

export default async function AdminAchievementsPage() {
  const principal = await requirePrincipal(["admin", "mentor"]);
  if (principal.role === "admin" && !principal.twoFactorEnabled) {
    redirect("/setup-2fa");
  }

  const [achievementsData, studentsData] = await Promise.all([
    fetchApiServer<AchievementsOverviewResponse>("/achievements"),
    fetchApiServer<StudentsListResponse>("/students"),
  ]);

  return (
    <AdminShell
      activeKey="achievements"
      principalId={principal.id}
      eyebrow="MILESTONE BADGES · /ADMIN/ACHIEVEMENTS · §20C"
      title="Scholar Achievements"
    >
      {achievementsData ? (
        <AchievementsView
          initialData={achievementsData}
          students={studentsData?.students ?? []}
        />
      ) : (
        <section className="surface-card">
          <p className="text-sm text-[var(--ink-secondary)]">
            Unable to load achievements.
          </p>
        </section>
      )}
    </AdminShell>
  );
}

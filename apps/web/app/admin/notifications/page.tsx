import type {
  CohortsListResponse,
  NotificationsListResponse,
  StudentsListResponse,
} from "@incepto/contracts";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { fetchApiServer } from "../../../lib/api-server";
import { requirePrincipal } from "../../../lib/auth-server";
import { AdminShell } from "../components/admin-shell";
import { NotificationsView } from "./notifications-view";

export const metadata: Metadata = {
  title: "Notifications · Admin",
};

export default async function AdminNotificationsPage() {
  const principal = await requirePrincipal(["admin"]);
  if (!principal.twoFactorEnabled) {
    redirect("/setup-2fa");
  }

  const [notifData, studentsData, cohortsData] = await Promise.all([
    fetchApiServer<NotificationsListResponse>("/notifications"),
    fetchApiServer<StudentsListResponse>("/students"),
    fetchApiServer<CohortsListResponse>("/cohorts"),
  ]);

  return (
    <AdminShell
      activeKey="notifications"
      principalId={principal.id}
      eyebrow="IN-APP NOTIFICATIONS · /ADMIN/NOTIFICATIONS · §14A"
      title="Notifications & Broadcasts"
    >
      {notifData ? (
        <NotificationsView
          initialData={notifData}
          students={studentsData?.students ?? []}
          cohorts={cohortsData?.cohorts ?? []}
        />
      ) : (
        <section className="surface-card">
          <p className="text-sm text-[var(--ink-secondary)]">
            Unable to load notifications.
          </p>
        </section>
      )}
    </AdminShell>
  );
}

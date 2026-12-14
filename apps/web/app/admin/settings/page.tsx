import type { AdminUsersListResponse } from "@incepto/contracts";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { fetchApiServer } from "../../../lib/api-server";
import { requirePrincipal } from "../../../lib/auth-server";
import { AdminShell } from "../components/admin-shell";
import { SettingsView } from "./settings-view";

export const metadata: Metadata = {
  title: "Staff & Settings · Admin",
};

export default async function AdminSettingsPage() {
  const principal = await requirePrincipal(["admin"]);
  if (!principal.twoFactorEnabled) {
    redirect("/setup-2fa");
  }

  const usersData =
    await fetchApiServer<AdminUsersListResponse>("/admin/users");

  return (
    <AdminShell
      activeKey="settings"
      principalId={principal.id}
      eyebrow="ROLES & ACCESS · /ADMIN/SETTINGS · §30D"
      title="Staff & User Settings"
    >
      {usersData ? (
        <SettingsView
          initialUsers={usersData.users}
          currentPrincipalId={principal.id}
        />
      ) : (
        <section className="surface-card">
          <p className="text-sm text-[var(--ink-secondary)]">
            Unable to load users.
          </p>
        </section>
      )}
    </AdminShell>
  );
}

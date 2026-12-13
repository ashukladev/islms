import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requirePrincipal } from "../../lib/auth-server";
import { BrandHeader } from "../components/brand-header";
import { LogoutButton } from "../components/logout-button";

export const metadata: Metadata = { title: "Admin Console" };

export default async function AdminPage() {
  const principal = await requirePrincipal(["admin"]);
  if (!principal.twoFactorEnabled) {
    redirect("/setup-2fa");
  }

  return (
    <>
      <BrandHeader />
      <main className="workspace-main">
        <section className="workspace-header">
          <div>
            <p className="eyebrow">Admin console</p>
            <h1>Operations overview</h1>
          </div>
          <LogoutButton />
        </section>
        <section className="empty-state">
          <h2>No dashboard data is configured</h2>
          <p>
            CMS, cohort, scholar, and reporting operations will appear here in
            later implementation phases.
          </p>
        </section>
      </main>
    </>
  );
}

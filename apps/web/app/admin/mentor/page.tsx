import type { Metadata } from "next";
import { requirePrincipal } from "../../../lib/auth-server";
import { BrandHeader } from "../../components/brand-header";
import { LogoutButton } from "../../components/logout-button";

export const metadata: Metadata = { title: "Mentor Workspace" };

export default async function MentorPage() {
  await requirePrincipal(["mentor"]);

  return (
    <>
      <BrandHeader />
      <main className="workspace-main">
        <section className="workspace-header">
          <div>
            <p className="eyebrow">Mentor workspace</p>
            <h1>Assigned scholars and cohorts</h1>
          </div>
          <LogoutButton />
        </section>
        <section className="empty-state">
          <h2>No mentor assignments are configured</h2>
          <p>
            Assigned cohorts and scholar progress will appear here after mentor
            assignments are added.
          </p>
        </section>
      </main>
    </>
  );
}

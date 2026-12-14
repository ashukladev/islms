import type { Metadata } from "next";
import { requirePrincipal } from "../../lib/auth-server";
import { BrandHeader } from "../components/brand-header";
import { LogoutButton } from "../components/logout-button";

export const metadata: Metadata = { title: "Scholar Workspace" };

export default async function StudentPage() {
  await requirePrincipal(["student"]);

  return (
    <>
      <BrandHeader />
      <main className="workspace-main">
        <section className="workspace-header">
          <div>
            <p className="eyebrow">Student workspace</p>
            <h1>Welcome, scholar</h1>
          </div>
          <LogoutButton />
        </section>
        <section className="empty-state">
          <h2>Your learning workspace is ready</h2>
          <p>
            Assigned courses, resources, and submissions will appear here in a
            later release.
          </p>
        </section>
      </main>
    </>
  );
}

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requirePrincipal } from "../../lib/auth-server";
import { BrandHeader } from "../components/brand-header";
import { SetupTotpForm } from "../components/setup-totp-form";

export const metadata: Metadata = { title: "Set up admin TOTP" };

export default async function SetupTwoFactorPage() {
  const principal = await requirePrincipal(["admin"]);
  if (principal.twoFactorEnabled) {
    redirect("/admin");
  }

  return (
    <>
      <BrandHeader />
      <main className="auth-main">
        <section className="auth-card wide-auth-card">
          <p className="eyebrow">Admin security</p>
          <h1>Set up two-factor authentication</h1>
          <p className="auth-intro">
            Admin access requires TOTP verification. Re-enter the demo password
            to start setup.
          </p>
          <SetupTotpForm />
        </section>
      </main>
    </>
  );
}

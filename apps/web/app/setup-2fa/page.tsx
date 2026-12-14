import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requirePrincipal } from "../../lib/auth-server";
import { BrandHeader } from "../components/brand-header";
import { LogoutButton } from "../components/logout-button";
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
      <main className="auth-shell">
        <section className="auth-card wide-auth-card">
          <div className="totp-header-row">
            <div>
              <p className="eyebrow">Admin security</p>
              <h1>Set up two-factor authentication</h1>
            </div>
            <LogoutButton />
          </div>
          <p className="auth-intro">
            Administrator access requires a time-based one-time password (TOTP)
            authenticator app to protect scholar and operational records.
          </p>
          <SetupTotpForm />
        </section>
      </main>
    </>
  );
}

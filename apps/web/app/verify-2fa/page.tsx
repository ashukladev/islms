import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requirePrincipal } from "../../lib/auth-server";
import { BrandHeader } from "../components/brand-header";
import { VerifyTotpForm } from "../components/verify-totp-form";

export const metadata: Metadata = { title: "Verify admin TOTP" };

export default async function VerifyTwoFactorPage() {
  const principal = await requirePrincipal(["admin"]);
  if (!principal.twoFactorEnabled) {
    redirect("/setup-2fa");
  }

  return (
    <>
      <BrandHeader />
      <main className="auth-main">
        <section className="auth-card">
          <p className="eyebrow">Admin security</p>
          <h1>Verify your sign-in</h1>
          <p className="auth-intro">
            Enter the six-digit code from your authenticator app.
          </p>
          <VerifyTotpForm />
        </section>
      </main>
    </>
  );
}

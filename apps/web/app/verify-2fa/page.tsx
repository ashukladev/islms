import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  getAuthSession,
  getTwoFactorChallengePending,
} from "../../lib/auth-server";
import { BrandHeader } from "../components/brand-header";
import { VerifyTotpForm } from "../components/verify-totp-form";

export const metadata: Metadata = { title: "Verify admin TOTP" };

export default async function VerifyTwoFactorPage() {
  const session = await getAuthSession();
  if (session.authenticated && session.principal) {
    if (session.principal.role === "student") {
      redirect("/scholars");
    }
    if (session.principal.role === "mentor") {
      redirect("/admin/mentor");
    }
    redirect(session.principal.twoFactorEnabled ? "/admin" : "/setup-2fa");
  }

  const pendingChallenge = await getTwoFactorChallengePending();
  if (!pendingChallenge) {
    redirect("/login");
  }

  const turnstileEnabled = process.env.TURNSTILE_ENABLED === "1";
  const turnstileSiteKey = process.env.TURNSTILE_SITE_KEY || undefined;

  return (
    <>
      <BrandHeader />
      <main className="auth-shell">
        <section className="auth-card">
          <p className="eyebrow">Admin security</p>
          <h1>Two-factor verification</h1>
          <p className="auth-intro">
            Enter the 6-digit code from your authenticator app or use one of
            your saved backup recovery codes.
          </p>
          <VerifyTotpForm
            turnstileEnabled={turnstileEnabled}
            turnstileSiteKey={turnstileSiteKey}
          />
        </section>
      </main>
    </>
  );
}

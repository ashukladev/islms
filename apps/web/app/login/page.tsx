import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthSession } from "../../lib/auth-server";
import { LoginForm } from "../components/login-form";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage() {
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

  const turnstileEnabled = process.env.TURNSTILE_ENABLED === "1";
  const turnstileSiteKey = process.env.TURNSTILE_SITE_KEY || undefined;
  const isProduction = process.env.NODE_ENV === "production";

  return (
    <main className="pen-login-shell">
      <aside className="pen-login-left">
        <div className="pen-login-brand-block">
          <Link
            href="/"
            className="pen-login-logo-plate"
            aria-label="Back to Incepto Scholars home"
          >
            <Image
              src="/Incepto_Logo_Attached.png"
              alt="Incepto Scholars"
              width={184}
              height={60}
              priority
            />
          </Link>
          <p className="pen-login-overline">
            INTERNAL OPERATIONS CONSOLE · ROUTE /INCEPTO-ADMIN
          </p>
          <h1>Incepto Scholars Admin Panel</h1>
          <p className="pen-login-subcopy">
            Restricted access for authorised administrators, Senior Scholar
            Managers, and assigned doctoral mentors. Every login and write
            action is recorded in the immutable audit trail.
          </p>
          <div className="pen-security-list">
            <p>
              <span aria-hidden="true">✓</span>
              2FA (TOTP) mandatory for Administrator role
            </p>
            <p>
              <span aria-hidden="true">✓</span>5 failed attempts triggers
              15-minute account lockout
            </p>
            <p>
              <span aria-hidden="true">✓</span>
              httpOnly SameSite=Lax Secure session cookies
            </p>
            <p>
              <span aria-hidden="true">✓</span>
              Append-only audit trail · PostgreSQL 18
            </p>
          </div>
        </div>
        <p className="pen-login-legal">
          Prismpoint Consulting Private Limited · CIN: U70200UP2025PTC226754
          <br />
          Internal Staff Only · Support: hello@example.com
        </p>
      </aside>
      <section className="pen-login-right" aria-label="Incepto Scholars login">
        <div className="pen-login-card">
          <LoginForm
            turnstileEnabled={turnstileEnabled}
            turnstileSiteKey={turnstileSiteKey}
            isProduction={isProduction}
          />
        </div>
      </section>
    </main>
  );
}

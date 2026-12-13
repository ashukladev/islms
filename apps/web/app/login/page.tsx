import type { Metadata } from "next";
import Image from "next/image";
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

  return (
    <main className="pen-login-shell">
      <aside className="pen-login-left">
        <div className="pen-login-brand-block">
          <div className="pen-login-logo-plate">
            <Image
              src="/Incepto_Logo_Attached.png"
              alt="Incepto Scholars"
              width={156}
              height={40}
              priority
            />
          </div>
          <p className="pen-login-overline">
            INTERNAL OPERATIONS CONSOLE · ROLE-BASED ACCESS
          </p>
          <h1>Incepto Scholars Portal</h1>
          <p className="pen-login-subcopy">
            Secure role-based access for students, mentors, and administrators.
            Every login and write action is recorded in the audit trail.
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
              Inactivity logout for protected workspaces
            </p>
            <p>
              <span aria-hidden="true">✓</span>
              PostgreSQL-backed sessions and append-only audit trail
            </p>
          </div>
        </div>
        <p className="pen-login-legal">
          Incepto Scholars · Role-based access
          <br />
          Internal Staff and Scholar Portal
        </p>
      </aside>
      <section className="pen-login-right" aria-label="Incepto Scholars login">
        <div className="pen-login-card">
          <LoginForm />
        </div>
      </section>
    </main>
  );
}
